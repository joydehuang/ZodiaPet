"use client";

import { useState } from "react";
import { PORTRAIT_PRODUCTS, type PortraitProduct } from "@/lib/portrait-products";
import { rememberPortraitPhoto } from "@/lib/portrait-checkout-photo";
import type { PortraitStyle } from "@/lib/portrait-styles";

export function PortraitTestCheckout({ photo, photoProof, style, creditsEnabled = false, testMode = true }: { photo: File; photoProof?: string; style: PortraitStyle; creditsEnabled?: boolean; testMode?: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function start(product: PortraitProduct) {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/checkout/portrait", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product, style }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.checkoutUrl !== "string" || typeof data.orderId !== "string") {
        throw new Error(data.error || "Could not start checkout.");
      }
      await rememberPortraitPhoto(data.orderId, photo, photoProof);
      window.location.assign(data.checkoutUrl);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not start checkout.");
      setPending(false);
    }
  }

  return (
    <aside className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-5">
      <h3 className="font-semibold">{creditsEnabled ? "Buy portrait credits" : "Portrait checkout"}{testMode ? " (test mode)" : ""}</h3>
      <p className="mt-2 text-sm">{testMode ? "No real charge. " : ""}Use this browser to return after payment. Volcengine Ark will use your selected photo to generate the pack.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        {(["hd", "print"] as const).map((product) => (
          <button key={product} type="button" disabled={pending} onClick={() => start(product)} className="rounded-lg border border-stone-500 bg-white px-4 py-2 text-sm disabled:opacity-60">
            {creditsEnabled ? `Buy ${PORTRAIT_PRODUCTS[product].credits} credits` : `Test ${product === "hd" ? "HD" : "Print"}`} · ${(PORTRAIT_PRODUCTS[product].priceCents / 100).toFixed(2)}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
    </aside>
  );
}
