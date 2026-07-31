type CompanionEmailInput = {
  to: string;
  petName: string;
  petImageUrl: string;
  returnUrl?: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function sendCompanionEmail({
  to,
  petName,
  petImageUrl,
  returnUrl,
}: CompanionEmailInput) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() ||
    "ZodiaPet <support@zodiapet.com>";
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const siteUrl = (() => {
    try {
      const url = new URL(configuredSiteUrl || "");
      if (
        url.protocol === "https:" &&
        url.hostname !== "localhost" &&
        url.hostname !== "127.0.0.1"
      ) {
        return url.origin;
      }
    } catch {
      // Use the production domain when configuration is missing or local-only.
    }
    return "https://www.zodiapet.com";
  })();

  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured.");
  }

  const safePetName = escapeHtml(petName);
  const safePetImageUrl = escapeHtml(petImageUrl);
  const safeReturnUrl = escapeHtml(returnUrl || siteUrl);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "✨ Your magical companion is waiting",
      text: [
        "Welcome to ZodiaPet ✨",
        "",
        `Your companion ${petName} has been created.`,
        "",
        "Keep this email safe.",
        "You can return anytime to continue your adventure.",
        "",
        siteUrl,
      ].join("\n"),
      html: `
        <div style="margin:0;background:#090d24;padding:36px 16px;color:#f8f5ff;font-family:Arial,sans-serif">
          <div style="max-width:560px;margin:0 auto;border:1px solid #39365f;border-radius:24px;background:#111633;padding:36px;text-align:center">
            <p style="margin:0;color:#f6cf6a;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase">Welcome to ZodiaPet ✨</p>
            <h1 style="margin:18px 0 10px;font-size:30px;line-height:1.2">Your magical companion is waiting</h1>
            <p style="margin:0 0 24px;color:#c9c5db;line-height:1.7">Your companion <strong style="color:#ffffff">${safePetName}</strong> has been created.</p>
            <img src="${safePetImageUrl}" alt="${safePetName}" width="360" style="display:block;width:100%;max-width:360px;height:auto;margin:0 auto 24px;border-radius:20px" />
            <p style="margin:0;color:#c9c5db;line-height:1.7">Keep this email safe.<br />You can return anytime to continue your adventure.</p>
            <a href="${safeReturnUrl}" style="display:inline-block;margin-top:28px;border-radius:999px;background:#f6cf6a;padding:14px 24px;color:#111633;font-weight:700;text-decoration:none">Open My Universe</a>
            <p style="margin:28px 0 0;color:#77738f;font-size:12px">zodiapet.com</p>
          </div>
        </div>
      `,
    }),
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => null)) as
    | { id?: string; message?: string; error?: { message?: string } }
    | null;
  if (!response.ok) {
    throw new Error(
      payload?.message ||
        payload?.error?.message ||
        `Resend returned HTTP ${response.status}.`,
    );
  }

  return { id: payload?.id || null };
}
