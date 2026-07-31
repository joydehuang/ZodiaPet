import { NextResponse } from "next/server";
import { creemApiUrl, creemProductId, isMemoryProduct } from "@/lib/creem";
import { getMemory, updateMemory } from "@/lib/memories/repository";
import { memoryPaymentsEnabled } from "@/lib/memories/access";
import { isImageProduct, isVideoProduct } from "@/lib/memory";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!memoryPaymentsEnabled()) {
    return NextResponse.json({ error: "Payments are not enabled." }, { status: 503 });
  }

  const apiKey = process.env.CREEM_API_KEY?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!apiKey || !siteUrl) {
    return NextResponse.json(
      { error: "Payment service is not configured." },
      { status: 503 },
    );
  }

  let input: { memoryId?: unknown; product?: unknown };
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const memoryId =
    typeof input.memoryId === "string" ? input.memoryId.trim() : "";
  if (!memoryId || !isMemoryProduct(input.product)) {
    return NextResponse.json({ error: "Invalid checkout selection." }, { status: 400 });
  }

  const product = input.product;
  const expectedMediaType = isVideoProduct(product) ? "video" : "photo";
  const productId = creemProductId(product);
  if (!productId) {
    return NextResponse.json(
      { error: "This product is not configured." },
      { status: 503 },
    );
  }

  const memory = await getMemory(memoryId);
  if (!memory || memory.status !== "completed") {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }
  if (
    (memory.media_type || "photo") === "photo" &&
    expectedMediaType === "video"
  ) {
    return NextResponse.json(
      { error: "This checkout does not match the selected Memory type." },
      { status: 400 },
    );
  }
  const alreadyUnlocked =
    (isImageProduct(product) && memory.payment_status === "paid") ||
    (isVideoProduct(product) && Boolean(memory.video_unlocked_at));
  if (alreadyUnlocked) {
    return NextResponse.json(
      { checkoutUrl: `${siteUrl}/memory/result/${encodeURIComponent(memoryId)}` },
    );
  }

  const successUrl = new URL(
    `/memory/result/${encodeURIComponent(memoryId)}?payment=success`,
    siteUrl,
  ).toString();
  const response = await fetch(`${creemApiUrl()}/v1/checkouts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      product_id: productId,
      request_id: crypto.randomUUID(),
      success_url: successUrl,
      metadata: {
        memoryId,
        product,
      },
    }),
  });
  const checkout = (await response.json().catch(() => null)) as
    | { checkout_url?: string; trace_id?: string; message?: string }
    | null;
  if (!response.ok || !checkout?.checkout_url) {
    console.error("Creem checkout creation failed", response.status, checkout?.trace_id);
    return NextResponse.json(
      { error: checkout?.message || "Could not start checkout." },
      { status: 502 },
    );
  }

  await updateMemory(memoryId, { purchase_option: product });
  return NextResponse.json({ checkoutUrl: checkout.checkout_url });
}
