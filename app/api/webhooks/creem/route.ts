import { NextResponse } from "next/server";
import {
  creemProductId,
  isMemoryProduct,
  verifyCreemWebhook,
} from "@/lib/creem";
import { getMemory, updateMemory } from "@/lib/memories/repository";
import { isImageProduct, isVideoProduct } from "@/lib/memory";

export const dynamic = "force-dynamic";

type CheckoutCompleted = {
  id?: string;
  eventType?: string;
  object?: {
    request_id?: string | null;
    status?: string;
    product?: { id?: string } | string;
    order?: { status?: string };
    metadata?: Record<string, unknown> | null;
  };
};

export async function POST(request: Request) {
  const secret = process.env.CREEM_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }

  const rawBody = await request.text();
  if (!verifyCreemWebhook(rawBody, request.headers.get("creem-signature"), secret)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: CheckoutCompleted;
  try {
    event = JSON.parse(rawBody) as CheckoutCompleted;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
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
