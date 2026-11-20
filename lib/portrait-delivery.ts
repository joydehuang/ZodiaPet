import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import sharp from "sharp";
import { generatePortraitPack } from "@/lib/image/portrait-pack";
import { loadAsset, savePrivateAsset } from "@/lib/memories/storage";
import type { PortraitProduct } from "@/lib/portrait-products";
import type { PortraitStyle } from "@/lib/portrait-styles";
import { supabaseRestUrl } from "@/lib/supabase/url";
import { portraitLivePayments, portraitTestPayments } from "@/lib/portrait-test-payments";
import { canUsePortraitEmailTicket, portraitEmailEnabled, sendPortraitReadyEmail } from "@/lib/email/sendPortraitReadyEmail";
import { PORTRAIT_CREDIT_COST, portraitCreditsEnabled, PortraitCreditsError, readPortraitBalance, requirePortraitCredits, reversePortraitCredit } from "@/lib/portrait-credit-ledger";
import { portraitPhotoCheckRequired, verifyPortraitPhoto } from "@/lib/image/portrait-photo-proof";

type Asset = { hd: string; print: string | null };
type Order = { product: PortraitProduct; style: PortraitStyle; source_asset: string; paid_at: string | null; delivery_assets: Asset[] | null; delivery_lease_until: string | null; credit_account_id?: string; credit_user_id?: string; creem_test_mode: boolean };

async function notifyPortraitDelivery(url: string, headers: Record<string, string>, id: string) {
  if (!portraitEmailEnabled()) return;
  const response = await fetch(`${url}&select=product,paid_at,delivery_email,delivery_email_sent_at&delivery_assets=not.is.null`, { headers, cache: "no-store" });
  if (!response.ok) throw new Error("Could not read portrait notification.");
  const [order] = await response.json() as { product: PortraitProduct; paid_at: string | null; delivery_email: string | null; delivery_email_sent_at: string | null }[];
  if (!order?.paid_at || !order.delivery_email || order.delivery_email_sent_at) return;

  await sendPortraitReadyEmail({ id, paidAt: order.paid_at, email: order.delivery_email, print: order.product === "print" });
  const marked = await fetch(`${url}&delivery_email_sent_at=is.null`, {
    method: "PATCH",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ delivery_email_sent_at: new Date().toISOString() }),
  });
  if (!marked.ok) throw new Error("Could not record portrait notification.");
}

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function portraitDelivery(request: NextRequest, id: string) {
  if (!portraitTestPayments() && !portraitLivePayments()) return fail("Portrait checkout is disabled.", 503);
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)) return fail("Order not found.", 404);
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const token = request.cookies.get(`portrait-${id}`)?.value;
  const file = request.nextUrl.searchParams.get("file");
  const ticket = request.nextUrl.searchParams.get("ticket");
  const emailedDownload = request.method === "GET" && Boolean(file && ticket && canUsePortraitEmailTicket(id, ticket));
  if (!key || (!token && !emailedDownload)) return fail("Order link not found or expired.", 404);
  const query = new URLSearchParams({ id: `eq.${id}` });
  if (!emailedDownload && token) query.set("access_hash", `eq.${createHash("sha256").update(token).digest("hex")}`);
  const headers = { Authorization: `Bearer ${key}`, apikey: key };
  try {
    const url = supabaseRestUrl(`portrait_orders?${query}`);
    const creditsEnabled = portraitCreditsEnabled();
    const creditFields = creditsEnabled ? ",credit_account_id,credit_user_id" : "";
    const response = await fetch(`${url}&select=product,style,source_asset,paid_at,delivery_assets,delivery_lease_until,creem_test_mode${creditFields}`, { headers, cache: "no-store" });
    if (!response.ok) throw new Error("Could not load order.");
    const [order] = await response.json() as Order[];
    if (!order) return fail("Order not found in this browser.", 404);
    if (!order.creem_test_mode && !portraitLivePayments()) return fail("Live portrait checkout is disabled.", 503);
    if (request.method === "GET" && !file) {
      const balance = order.delivery_assets && order.credit_account_id
        ? await readPortraitBalance(order.credit_account_id, order.creem_test_mode).catch(() => undefined)
        : undefined;
      return NextResponse.json({
        paid: Boolean(order.paid_at), ready: Boolean(order.paid_at && order.delivery_assets), print: order.product === "print",
        generating: !order.delivery_assets && Date.parse(order.delivery_lease_until || "") > Date.now(), balance,
        photoCheckRequired: portraitPhotoCheckRequired() || Boolean(order.credit_account_id),
      }, { headers: { "Cache-Control": "private, no-store" } });
    }
    if (!order.paid_at) return fail("Payment has not been confirmed.", 402);
    if (request.method === "GET") {
      const match = /^(hd|print)-([1-3])$/.exec(file || "");
      if (!match || (match[1] === "print" && order.product !== "print")) return fail("File not found.", 404);
      const asset = order.delivery_assets?.[Number(match[2]) - 1];
      const path = match[1] === "print" ? asset?.print : asset?.hd;
      if (!path?.startsWith("supabase://memory-originals/")) return fail("File not found.", 404);
      return new Response(await loadAsset(path, request.nextUrl.origin), { headers: {
        "Content-Type": "image/jpeg", "Content-Disposition": `attachment; filename="zodiapet-${file}.jpg"`,
        "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
      } });
    }
    if (request.nextUrl.searchParams.get("action") === "notify") {
      if (!portraitEmailEnabled()) return fail("Email delivery is not configured.", 503);
      const { email } = (await request.json().catch(() => ({})) || {}) as { email?: unknown };
      const address = typeof email === "string" ? email.trim() : "";
      if (address.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address)) return fail("Enter a valid email address.", 400);
      const registration = await fetch(`${url}&delivery_email=is.null&select=delivery_email`, {
        method: "PATCH",
        headers: { ...headers, "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify({ delivery_email: address }),
      });
      if (!registration.ok) throw new Error("Could not save notification.");
      if (!(await registration.json() as unknown[]).length) {
        const current = await fetch(`${url}&select=delivery_email`, { headers, cache: "no-store" });
        if (!current.ok) throw new Error("Could not check notification.");
        const [registered] = await current.json() as { delivery_email: string | null }[];
        if (registered?.delivery_email !== address) return fail("This order already has an email address.", 409);
      }
      await notifyPortraitDelivery(url, headers, id);
      return NextResponse.json({ subscribed: true });
    }
    if (order.delivery_assets) return NextResponse.json({ ready: true });
    const accountId = order.credit_account_id;
    const creditUser = order.credit_user_id;
    if (order.source_asset === "browser:credit-photo" && (!accountId || !creditUser)) {
      return fail("This credit order cannot generate while credit billing is disabled.", 503);
    }
    if (accountId) {
      try {
        await requirePortraitCredits(accountId, 3 * PORTRAIT_CREDIT_COST.hd, order.creem_test_mode);
      } catch (error) {
        if (error instanceof PortraitCreditsError && error.status === 402) return fail("Waiting for the purchased credits to reach your wallet.", 425);
        throw error;
      }
    }
    if (process.env.VOLCENGINE_IMAGE_API_URL && process.env.VOLCENGINE_IMAGE_API_URL !== "https://ark.cn-beijing.volces.com/api/v3/images/generations") return fail("Ark endpoint is not allowed.", 503);
    const length = Number(request.headers.get("content-length"));
    if (!Number.isSafeInteger(length) || length < 1 || length > 4 * 1024 * 1024) return fail("Choose a photo under 4 MB.", 413);
    const form = await request.formData().catch(() => null);
    const photoFile = form?.get("photo");
    if (!(photoFile instanceof File) || !photoFile.size) return fail("Choose the original photo.", 400);
    let photo: Blob;
    try {
      const source = sharp(await photoFile.arrayBuffer(), { limitInputPixels: 25_000_000 });
      const metadata = await source.metadata();
      if (!["jpeg", "png", "webp"].includes(metadata.format || "")) throw new Error("Unsupported photo.");
      const clean = await source.rotate().resize({ width: 1440, height: 1440, fit: "inside", withoutEnlargement: true }).flatten({ background: "#fff" }).jpeg({ quality: 88 }).toBuffer();
      photo = new Blob([new Uint8Array(clean)], { type: "image/jpeg" });
    } catch {
      return fail("Choose a valid JPEG, PNG, or WebP photo.", 400);
    }
    if ((accountId || portraitPhotoCheckRequired()) && !await verifyPortraitPhoto(photoFile, form?.get("proof") ?? null)) {
      return fail("Select the original photo again so we can check it before generating.", 422);
    }
    const lease = randomUUID();
    const eligible = encodeURIComponent(`(delivery_lease_until.is.null,delivery_lease_until.lt.${new Date().toISOString()})`);
    const patch = (filter: string, body: Record<string, unknown>) => fetch(`${url}&${filter}`, {
      method: "PATCH", headers: { ...headers, "Content-Type": "application/json", Prefer: "return=representation" }, body: JSON.stringify(body),
    });
    const claim = await patch(`paid_at=not.is.null&delivery_assets=is.null&or=${eligible}`, {
      delivery_lease: lease, delivery_lease_until: new Date(Date.now() + 6 * 60_000).toISOString(),
    });
    if (!claim.ok) throw new Error("Could not claim order.");
    if (!(await claim.json() as unknown[]).length) return fail("Generation is already running. Refresh shortly.", 409);
    const ownsLease = `delivery_lease=eq.${lease}`;
    const generate = async () => {
      const debits: string[] = [];
      try {
        const credits = accountId && creditUser
          ? { accountId, userId: creditUser, attempt: lease, testMode: order.creem_test_mode, onDebit: (transactionId: string) => debits.push(transactionId) }
          : undefined;
        const pack = await generatePortraitPack({ photo, orderId: id, product: order.product, style: order.style, credits });
        const deliveryAssets = await Promise.all(pack.map(async ({ original, print }, index) => {
          const bytes = await sharp(await original.arrayBuffer()).rotate().jpeg({ quality: 95 }).toBuffer();
          return {
            hd: await savePrivateAsset("memory-originals", new Blob([new Uint8Array(bytes)], { type: "image/jpeg" }), `${id}-hd-${index + 1}.jpg`),
            print: print ? await savePrivateAsset("memory-originals", new Blob([new Uint8Array(print)], { type: "image/jpeg" }), `${id}-print-${index + 1}.jpg`) : null,
          };
        }));
        const complete = await patch(ownsLease, { delivery_assets: deliveryAssets, delivery_lease: null, delivery_lease_until: null });
        if (!complete.ok || !(await complete.json() as unknown[]).length) throw new Error("Could not finish delivery.");
        await notifyPortraitDelivery(url, headers, id).catch(() => console.error("Portrait ready notification failed."));
        const balance = accountId ? await readPortraitBalance(accountId, order.creem_test_mode).catch(() => undefined) : undefined;
        return NextResponse.json({ ready: true, balance });
      } catch {
        if (accountId) await Promise.allSettled(debits.map((transactionId) => reversePortraitCredit(accountId, transactionId, order.creem_test_mode)));
        await patch(ownsLease, { delivery_lease: null, delivery_lease_until: null }).catch(() => undefined);
        return fail("Could not generate the pack. Your order is still paid; try again here.", 502);
      }
    };
    if (process.env.VERCEL === "1") {
      waitUntil(generate().catch(() => console.error("Portrait background generation failed.")));
      return NextResponse.json({ generating: true }, { status: 202 });
    }
    return generate();
  } catch (error) {
    if (error instanceof PortraitCreditsError) return fail(error.message, error.status);
    return fail("Could not access portrait delivery.", 502);
  }
}
