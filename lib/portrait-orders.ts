import { supabaseRestUrl } from "@/lib/supabase/url";
import { portraitCreditsEnabled } from "./portrait-credit-ledger";

export async function confirmPortraitPayment(input: {
  orderId: string;
  requestId: string | null | undefined;
  productId: string | undefined;
  customerId?: string;
}) {
  if (
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(input.orderId) ||
    input.requestId !== input.orderId ||
    !input.productId
  ) return false;

  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) throw new Error("Portrait order storage is not configured.");

  const query = new URLSearchParams({
    id: `eq.${input.orderId}`,
    creem_product_id: `eq.${input.productId}`,
    creem_test_mode: "eq.true",
    select: "paid_at",
  });
  const url = supabaseRestUrl(`portrait_orders?${query}`);
  const headers = { Authorization: `Bearer ${key}`, apikey: key };
  if (portraitCreditsEnabled()) {
    const response = await fetch(`${url}&select=source_asset,credit_customer_id`, { headers, cache: "no-store" });
    if (!response.ok) throw new Error("Could not validate portrait customer.");
    const [order] = await response.json() as { source_asset: string; credit_customer_id?: string }[];
    if (!order) return false;
    if (order.source_asset === "browser:credit-photo" &&
      (!input.customerId || input.customerId !== order.credit_customer_id)) return false;
  }
  const response = await fetch(`${url}&paid_at=is.null`, {
    method: "PATCH",
    headers: { ...headers, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ paid_at: new Date().toISOString() }),
  });
  if (!response.ok) throw new Error("Could not confirm portrait payment.");
  const updated = (await response.json()) as { paid_at: string }[];
  if (updated.length > 0) return true;

  const existing = await fetch(url, { headers, cache: "no-store" });
  if (!existing.ok) throw new Error("Could not check portrait payment state.");
  const orders = (await existing.json()) as { paid_at: string | null }[];
  return Boolean(orders[0]?.paid_at);
}
