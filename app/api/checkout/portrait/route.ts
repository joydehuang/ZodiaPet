import { createHash, randomBytes, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { portraitDelivery } from "@/lib/portrait-delivery";
import { PORTRAIT_TEST_CREEM_URL, portraitTestPayments } from "@/lib/portrait-test-payments";
import { PORTRAIT_STYLES } from "@/lib/portrait-styles";
import { supabaseProjectUrl, supabaseRestUrl } from "@/lib/supabase/url";
import { portraitCreditsEnabled, PortraitCreditsError } from "@/lib/portrait-credit-ledger";
import { ensurePortraitWallet, PORTRAIT_SESSION_COOKIE, portraitCreditUser } from "@/lib/portrait-credit-session";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return portraitDelivery(request, request.nextUrl.searchParams.get("order") || "");
}

export async function POST(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get("order");
  if (orderId) return portraitDelivery(request, orderId);
  const payments = portraitTestPayments();
  const storageKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!payments || !storageKey || !siteUrl || !supabaseProjectUrl) {
    return NextResponse.json({ error: "Portrait test checkout is not enabled." }, { status: 503 });
  }

  const input = await request.json().catch(() => null) as { product?: unknown; style?: unknown } | null;
  const product = input?.product;
  const style = PORTRAIT_STYLES.find((entry) => entry.id === input?.style);
  if ((product !== "hd" && product !== "print") || !style) {
    return NextResponse.json({ error: "Choose a portrait pack." }, { status: 400 });
  }

  const credits = portraitCreditsEnabled();
  const productId = credits
    ? (product === "hd" ? process.env.CREEM_PORTRAIT_CREDITS_HD_TEST_PRODUCT_ID : process.env.CREEM_PORTRAIT_CREDITS_PRINT_TEST_PRODUCT_ID)?.trim()
    : payments.productIds[product];
  if (!productId?.startsWith("prod_") || (credits && Object.values(payments.productIds).includes(productId))) {
    return NextResponse.json({ error: "This test pack is not configured." }, { status: 503 });
  }

  const id = randomUUID();
  const token = randomBytes(32).toString("hex");
  const accessHash = createHash("sha256").update(token).digest("hex");
  try {
    const user = credits ? await portraitCreditUser(request.cookies.get(PORTRAIT_SESSION_COOKIE)?.value) : null;
    if (credits && !user) return NextResponse.json({ error: "Sign in to use your portrait credits." }, { status: 401 });
    const wallet = user ? await ensurePortraitWallet(user) : null;
    const order = await fetch(supabaseRestUrl("portrait_orders"), {
      method: "POST",
      headers: { Authorization: `Bearer ${storageKey}`, apikey: storageKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        id, product, style: style.id, access_hash: accessHash, source_asset: wallet ? "browser:credit-photo" : "browser:photo",
        creem_product_id: productId, creem_test_mode: true,
        ...(wallet && { credit_account_id: wallet.accountId, credit_user_id: wallet.userId, credit_customer_id: wallet.customerId }),
      }),
    });
    if (!order.ok) throw new Error("Could not save portrait order.");
    const checkout = await fetch(`${PORTRAIT_TEST_CREEM_URL}/v1/checkouts`, {
      method: "POST",
      headers: { "x-api-key": payments.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: productId,
        request_id: id,
        success_url: new URL(`/portrait-order/${id}`, siteUrl).toString(),
        metadata: { portraitOrderId: id },
        ...(wallet && { customer: { id: wallet.customerId } }),
      }),
    });
    const data = await checkout.json().catch(() => null) as { checkout_url?: string } | null;
    if (!checkout.ok || !data?.checkout_url) throw new Error("Could not start test checkout.");
    const response = NextResponse.json({ orderId: id, checkoutUrl: data.checkout_url });
    response.cookies.set(`portrait-${id}`, token, {
      httpOnly: true, sameSite: "lax", secure: new URL(siteUrl).protocol === "https:",
      path: "/", maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    if (error instanceof PortraitCreditsError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Could not start portrait test checkout." }, { status: 502 });
  }
}
