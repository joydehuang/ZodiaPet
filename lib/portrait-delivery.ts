import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { generatePortraitPack } from "@/lib/image/portrait-pack";
import { loadAsset, savePrivateAsset } from "@/lib/memories/storage";
import type { PortraitProduct } from "@/lib/portrait-products";
import type { PortraitStyle } from "@/lib/portrait-styles";
import { supabaseRestUrl } from "@/lib/supabase/url";
import { portraitTestPayments } from "@/lib/portrait-test-payments";

type Asset = { hd: string; print: string | null };
type Order = { product: PortraitProduct; style: PortraitStyle; paid_at: string | null; delivery_assets: Asset[] | null };

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function portraitDelivery(request: NextRequest, id: string) {
  if (!portraitTestPayments()) return fail("Test checkout is disabled.", 503);
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)) return fail("Order not found.", 404);
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const token = request.cookies.get(`portrait-${id}`)?.value;
  if (!key || !token) return fail("Order not found in this browser.", 404);
  const query = new URLSearchParams({ id: `eq.${id}`, access_hash: `eq.${createHash("sha256").update(token).digest("hex")}`, creem_test_mode: "eq.true" });
  const headers = { Authorization: `Bearer ${key}`, apikey: key };
  try {
    const url = supabaseRestUrl(`portrait_orders?${query}`);
    const response = await fetch(`${url}&select=product,style,paid_at,delivery_assets`, { headers, cache: "no-store" });
    if (!response.ok) throw new Error("Could not load order.");
    const [order] = await response.json() as Order[];
    if (!order) return fail("Order not found in this browser.", 404);
    const file = request.nextUrl.searchParams.get("file");
    if (request.method === "GET" && !file) return NextResponse.json({
      paid: Boolean(order.paid_at), ready: Boolean(order.paid_at && order.delivery_assets), print: order.product === "print",
    }, { headers: { "Cache-Control": "private, no-store" } });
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
    if (order.delivery_assets) return NextResponse.json({ ready: true });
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
    try {
      const pack = await generatePortraitPack({ photo, orderId: id, product: order.product, style: order.style });
      const deliveryAssets = await Promise.all(pack.map(async ({ original, print }, index) => {
        const bytes = await sharp(await original.arrayBuffer()).rotate().jpeg({ quality: 95 }).toBuffer();
        return {
          hd: await savePrivateAsset("memory-originals", new Blob([new Uint8Array(bytes)], { type: "image/jpeg" }), `${id}-hd-${index + 1}.jpg`),
          print: print ? await savePrivateAsset("memory-originals", new Blob([new Uint8Array(print)], { type: "image/jpeg" }), `${id}-print-${index + 1}.jpg`) : null,
        };
      }));
      const complete = await patch(ownsLease, { delivery_assets: deliveryAssets, delivery_lease: null, delivery_lease_until: null });
      if (!complete.ok || !(await complete.json() as unknown[]).length) throw new Error("Could not finish delivery.");
      return NextResponse.json({ ready: true });
    } catch {
      await patch(ownsLease, { delivery_lease: null, delivery_lease_until: null }).catch(() => undefined);
      return fail("Could not generate the pack. Your test order is still paid; try again here.", 502);
    }
  } catch {
    return fail("Could not access portrait delivery.", 502);
  }
}
