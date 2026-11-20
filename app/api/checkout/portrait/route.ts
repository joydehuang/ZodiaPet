import { createHash, randomBytes, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { portraitDelivery } from "@/lib/portrait-delivery";
import { PORTRAIT_LIVE_CREEM_URL, PORTRAIT_TEST_CREEM_URL, portraitLiveCheckoutRequested, portraitLivePayments, portraitTestCreditPacks, portraitTestPayments } from "@/lib/portrait-test-payments";
import { PORTRAIT_PRODUCTS, type PortraitProduct } from "@/lib/portrait-products";
import { PORTRAIT_STYLES } from "@/lib/portrait-styles";
import { supabaseProjectUrl, supabaseRestUrl } from "@/lib/supabase/url";
import { portraitCreditsEnabled, PortraitCreditsError } from "@/lib/portrait-credit-ledger";
import { ensurePortraitWallet, PORTRAIT_SESSION_COOKIE, portraitCreditUser } from "@/lib/portrait-credit-session";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

async function verifyLivePack(apiKey: string, id: string, product: PortraitProduct) {
  const expected = PORTRAIT_PRODUCTS[product];
  const response = await fetch(`${PORTRAIT_LIVE_CREEM_URL}/v1/products?product_id=${encodeURIComponent(id)}`, {
    headers: { "x-api-key": apiKey }, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return false;
  const pack = await response.json();
  const grants = Array.isArray(pack?.features) ? pack.features.filter((feature: { type?: string }) => feature?.type === "customerCredits") : [];
  return pack?.id === id && pack.status === "active" && pack.price === expected.priceCents &&
    pack.currency === expected.currency && pack.billing_type === "onetime" && grants.length === 1 &&
    String(grants[0].customer_credits?.amount) === String(expected.credits) &&
    grants[0].customer_credits?.requires_moderation === true;
}

export async function GET(request: NextRequest) {
  return portraitDelivery(request, request.nextUrl.searchParams.get("order") || "");
}

export async function POST(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get("order");
  if (orderId) return portraitDelivery(request, orderId);
  const liveRequested = portraitLiveCheckoutRequested();
  if (liveRequested && !["www.zodiapet.com", "zodiapet.com"].includes(request.nextUrl.hostname)) {
    return NextResponse.json({ error: "Use zodiapet.com for live checkout." }, { status: 403 });
  }
  const livePayments = portraitLivePayments();
  const payments = liveRequested ? livePayments : portraitTestPayments();
  const testMode = !liveRequested;
  const storageKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!payments || !storageKey || !siteUrl || !supabaseProjectUrl) {
    return NextResponse.json({ error: "Portrait checkout is not configured." }, { status: 503 });
  }

  const input = await request.json().catch(() => null) as { product?: unknown; style?: unknown } | null;
  const product = input?.product;
  const style = PORTRAIT_STYLES.find((entry) => entry.id === input?.style);
  if ((product !== "hd" && product !== "print") || !style) {
    return NextResponse.json({ error: "Choose a portrait pack." }, { status: 400 });
  }

  const credits = portraitCreditsEnabled();
  const productId = !testMode ? payments.productIds[product] : credits ? portraitTestCreditPacks()?.[product] : payments.productIds[product];
  if (!productId?.startsWith("prod_") || (testMode && credits && Object.values(payments.productIds).includes(productId))) {
    return NextResponse.json({ error: "This portrait pack is not configured." }, { status: 503 });
  }

  const id = randomUUID();
  const token = randomBytes(32).toString("hex");
  const accessHash = createHash("sha256").update(token).digest("hex");
  try {
    const user = credits ? await portraitCreditUser(request.cookies.get(PORTRAIT_SESSION_COOKIE)?.value) : null;
    if (credits && !user) return NextResponse.json({ error: "Sign in to use your portrait credits." }, { status: 401 });
    if (!testMode && !await verifyLivePack(payments.apiKey, productId, product)) {
      return NextResponse.json({ error: "This pack is not ready for live payments." }, { status: 503 });
    }
    const wallet = user ? await ensurePortraitWallet(user) : null;
    const order = await fetch(supabaseRestUrl("portrait_orders"), {
      method: "POST",
      headers: { Authorization: `Bearer ${storageKey}`, apikey: storageKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        id, product, style: style.id, access_hash: accessHash, source_asset: wallet ? "browser:credit-photo" : "browser:photo",
        creem_product_id: productId, creem_test_mode: testMode,
        ...(wallet && { credit_account_id: wallet.accountId, credit_user_id: wallet.userId, credit_customer_id: wallet.customerId }),
      }),
    });
    if (!order.ok) throw new Error("Could not save portrait order.");
    const checkout = await fetch(`${testMode ? PORTRAIT_TEST_CREEM_URL : PORTRAIT_LIVE_CREEM_URL}/v1/checkouts`, {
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
    if (!checkout.ok || !data?.checkout_url) throw new Error("Could not start checkout.");
    const response = NextResponse.json({ orderId: id, checkoutUrl: data.checkout_url });
    response.cookies.set(`portrait-${id}`, token, {
      httpOnly: true, sameSite: "lax", secure: new URL(siteUrl).protocol === "https:",
      path: "/", maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    if (error instanceof PortraitCreditsError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: "Could not start portrait checkout." }, { status: 502 });
  }
}
