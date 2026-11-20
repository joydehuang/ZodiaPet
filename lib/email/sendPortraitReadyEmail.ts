import { createHmac, timingSafeEqual } from "node:crypto";

const tenDays = 10 * 24 * 60 * 60 * 1000;

export function portraitEmailEnabled() {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.PORTRAIT_EMAIL_LINK_SECRET?.trim() && emailOrigin());
}

function emailOrigin() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL || "");
    return url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

function signature(id: string, expiry: string) {
  const secret = process.env.PORTRAIT_EMAIL_LINK_SECRET?.trim();
  return secret ? createHmac("sha256", secret).update(`portrait-download:v1:${id}:${expiry}`).digest("hex") : null;
}

export function canUsePortraitEmailTicket(id: string, ticket: string) {
  const match = /^(\d{13})\.([0-9a-f]{64})$/.exec(ticket);
  if (!match || Number(match[1]) <= Date.now()) return false;
  const expected = signature(id, match[1]);
  return Boolean(expected && timingSafeEqual(Buffer.from(match[2], "hex"), Buffer.from(expected, "hex")));
}

export async function sendPortraitReadyEmail(input: { id: string; email: string; paidAt: string; print: boolean }) {
  const expiry = String(Date.parse(input.paidAt) + tenDays);
  const signed = signature(input.id, expiry);
  const origin = emailOrigin();
  if (!signed || !origin || Number(expiry) <= Date.now()) throw new Error("Portrait email links are unavailable.");
  const links: string[] = [];
  for (const group of input.print ? ["hd", "print"] : ["hd"]) {
    for (const index of [1, 2, 3]) {
      const url = new URL("/api/checkout/portrait", origin);
      url.search = new URLSearchParams({ order: input.id, file: `${group}-${index}`, ticket: `${expiry}.${signed}` }).toString();
      links.push(`${group === "hd" ? "HD portrait" : "300 DPI print"} ${index}: ${url}`);
    }
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `portrait-ready-v1-${input.id}`,
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM?.trim() || "ZodiaPet <support@zodiapet.com>",
      to: [input.email],
      subject: "Your ZodiaPet portraits are ready",
      text: ["Your portraits are ready to download.", "These private links expire ten days after payment. Please don't forward them.", "", ...links].join("\n"),
    }),
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Portrait email failed (${response.status}).`);
}
