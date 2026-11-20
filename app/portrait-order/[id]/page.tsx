import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";
import { supabaseRestUrl } from "@/lib/supabase/url";
import { PORTRAIT_PRODUCTS, type PortraitProduct } from "@/lib/portrait-products";
import { PortraitTestDelivery } from "@/components/PortraitTestDelivery";
import { portraitEmailEnabled } from "@/lib/email/sendPortraitReadyEmail";
import { portraitLivePayments, portraitTestPayments } from "@/lib/portrait-test-payments";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Portrait Order", robots: { index: false, follow: false } };

async function loadOrder(id: string) {
  if ((!portraitTestPayments() && !portraitLivePayments()) ||
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)) return null;
  const token = cookies().get(`portrait-${id}`)?.value;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!token || !key) return null;

  const query = new URLSearchParams({
    id: `eq.${id}`,
    access_hash: `eq.${createHash("sha256").update(token).digest("hex")}`,
    select: "product,creem_test_mode",
  });
  const response = await fetch(supabaseRestUrl(`portrait_orders?${query}`), {
    headers: { Authorization: `Bearer ${key}`, apikey: key },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Could not load test order.");
  const [order] = await response.json() as { product: PortraitProduct; creem_test_mode: boolean }[];
  if (order && !order.creem_test_mode && !portraitLivePayments()) return null;
  return order ?? null;
}

export default async function PortraitOrderPage({ params }: { params: { id: string } }) {
  const order = await loadOrder(params.id).catch(() => undefined);
  return (
    <main className="min-h-screen bg-stone-50 px-6 py-20 text-stone-900">
      <div className="mx-auto max-w-xl">
        <h1 className="font-serif text-4xl">{order?.creem_test_mode ? "Portrait test order" : "Portrait order"}</h1>
        {order ? (
          <>
            <p className="mt-4">{PORTRAIT_PRODUCTS[order.product].title}</p>
            <PortraitTestDelivery orderId={params.id} print={order.product === "print"} testMode={order.creem_test_mode} emailEnabled={portraitEmailEnabled()} />
          </>
        ) : <p className="mt-4">{order === null ? "Order not available in this browser." : "Unable to check payment right now. Please refresh."}</p>}
        <Link href="/" className="mt-8 block underline">Back to ZodiaPet</Link>
      </div>
    </main>
  );
}
