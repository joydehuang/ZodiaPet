import { NextResponse } from "next/server";
import {
  creemProductId,
  isMemoryProduct,
  verifyCreemWebhook,
} from "@/lib/creem";
import { getMemory, updateMemory } from "@/lib/memories/repository";
import { isImageProduct, isVideoProduct } from "@/lib/memory";
import { confirmPortraitPayment } from "@/lib/portrait-orders";
import { portraitLivePayments, portraitTestPayments } from "@/lib/portrait-test-payments";

export const dynamic = "force-dynamic";

type CheckoutCompleted = {
  id?: string;
  eventType?: string;
  object?: {
    request_id?: string | null;
    status?: string;
    mode?: string;
    product?: { id?: string } | string;
    customer?: { id?: string } | string;
    order?: { status?: string };
    metadata?: Record<string, unknown> | null;
  };
};

export async function POST(request: Request) {
  const secret = process.env.CREEM_WEBHOOK_SECRET?.trim();
  const portraitSecret = portraitTestPayments()?.webhookSecret;
  if (!secret && !portraitSecret) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("creem-signature");
  const portraitSignature = Boolean(portraitSecret && verifyCreemWebhook(rawBody, signature, portraitSecret));
  const legacySignature = Boolean(secret && verifyCreemWebhook(rawBody, signature, secret));
  if (!portraitSignature && !legacySignature) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: CheckoutCompleted;
  try {
    event = JSON.parse(rawBody) as CheckoutCompleted;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  if (event.eventType === "credits.granted") {
    return portraitSignature || legacySignature
      ? NextResponse.json({ received: true })
      : NextResponse.json({ error: "Invalid credits signature." }, { status: 401 });
  }
  if (event.eventType !== "checkout.completed") {
    return NextResponse.json({ received: true });
  }

  const checkout = event.object;
  const metadata = checkout?.metadata;
  const memoryId =
    typeof metadata?.memoryId === "string"
      ? metadata.memoryId
      : typeof checkout?.request_id === "string"
        ? checkout.request_id
        : "";
  const product = metadata?.product;
  const deliveredProductId =
    typeof checkout?.product === "string"
      ? checkout.product
      : checkout?.product?.id;

  if (typeof metadata?.portraitOrderId === "string") {
    const live = portraitLivePayments();
    const isLivePortrait = Boolean(legacySignature && live && deliveredProductId &&
      Object.values(live.productIds).includes(deliveredProductId) && checkout?.mode !== "test");
    if (!portraitSignature && !isLivePortrait) {
      return NextResponse.json({ error: "Invalid portrait payment signature." }, { status: 401 });
    }
    if (checkout?.status !== "completed" || checkout.order?.status !== "paid") {
      return NextResponse.json({ error: "Portrait payment is not complete." }, { status: 400 });
    }
    const confirmed = await confirmPortraitPayment({
      orderId: metadata.portraitOrderId,
      requestId: checkout.request_id,
      productId: deliveredProductId,
      customerId: typeof checkout.customer === "string" ? checkout.customer : checkout.customer?.id,
      testMode: !isLivePortrait,
    });
    return confirmed
      ? NextResponse.json({ received: true })
      : NextResponse.json({ error: "Portrait order does not match payment." }, { status: 400 });
  }

  if (!legacySignature) {
    return NextResponse.json({ error: "Invalid legacy payment signature." }, { status: 401 });
  }

  if (
    !memoryId ||
    !isMemoryProduct(product) ||
    checkout?.status !== "completed" ||
    checkout.order?.status !== "paid" ||
    !deliveredProductId ||
    deliveredProductId !== creemProductId(product)
  ) {
    return NextResponse.json({ error: "Invalid checkout data." }, { status: 400 });
  }

  const memory = await getMemory(memoryId);
  if (!memory) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }

  // Setting the same state again makes Creem retries safe.
  if (isImageProduct(product) && memory.payment_status !== "paid") {
    await updateMemory(memoryId, {
      payment_status: "paid",
      purchase_option: product,
    });
  } else if (isVideoProduct(product) && !memory.video_unlocked_at) {
    await updateMemory(memoryId, {
      video_unlocked_at: new Date().toISOString(),
      purchase_option: product,
    });
  }

  return NextResponse.json({ received: true });
}
