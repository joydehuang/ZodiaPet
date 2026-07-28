"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Download, LoaderCircle, Share2, Sparkles } from "lucide-react";
import { trackMemoryEvent } from "@/lib/analytics/memory-events";
import {
  MEMORY_PRODUCTS,
  MemoryProductId,
} from "@/lib/memory";

export function MemoryOfferOptions({
  memoryId,
  companionName,
  paymentsEnabled,
  downloadUrl,
  socialImageUrl,
  onSelect,
}: {
  memoryId: string;
  companionName: string;
  paymentsEnabled: boolean;
  downloadUrl: string;
  socialImageUrl: string;
  onSelect?: (product: MemoryProductId) => void;
}) {
  const viewed = useRef(false);
  const [selected, setSelected] = useState<MemoryProductId | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    trackMemoryEvent({
      event: "offer_viewed",
      memoryId,
      companion: companionName,
    });
  }, [companionName, memoryId]);

  async function select(product: MemoryProductId) {
    trackMemoryEvent({
      event: "checkout_intent",
      memoryId,
      companion: companionName,
      product,
    });
    onSelect?.(product);
    if (onSelect) return;

    setSelected(product);
    setError("");
    try {
      const response = await fetch("/api/checkout/creem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memoryId, product }),
      });
      const value = (await response.json()) as {
        checkoutUrl?: string;
        error?: string;
      };
      if (!response.ok || !value.checkoutUrl) {
        throw new Error(value.error || "Could not start checkout.");
      }
      window.location.assign(value.checkoutUrl);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not start checkout.");
      setSelected(null);
    }
  }

  return (
    <div className="mt-8 grid gap-4 text-left md:grid-cols-2">
      {(Object.keys(MEMORY_PRODUCTS) as MemoryProductId[]).map(
        (productId) => {
          const product = MEMORY_PRODUCTS[productId];
          const social = productId === "socialShare";
          const Icon = social ? Share2 : Download;
          const buttonClass = `mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition ${
            social
              ? "border border-violet-200/20 bg-violet-300/10 text-violet-100 hover:bg-violet-300/15"
              : "bg-brand-gold text-brand-cosmic shadow-[0_12px_35px_rgba(255,215,106,.15)] hover:brightness-105"
          }`;

          return (
            <article
              key={productId}
              className={`relative flex flex-col overflow-hidden rounded-[1.8rem] border p-6 ${
                social
                  ? "border-violet-300/18 bg-violet-400/[.055]"
                  : "border-brand-gold/25 bg-brand-gold/[.065] shadow-[0_0_45px_rgba(255,215,106,.07)]"
              }`}
            >
              {!social ? (
                <span className="absolute right-4 top-4 rounded-full border border-brand-gold/20 bg-brand-gold/10 px-3 py-1 text-[9px] font-bold uppercase tracking-[.16em] text-brand-gold">
                  Keep forever
                </span>
              ) : null}
              <span
                className={`grid size-11 place-items-center rounded-2xl ${
                  social
                    ? "bg-violet-300/10 text-violet-200"
                    : "bg-brand-gold/10 text-brand-gold"
                }`}
              >
                <Icon size={21} />
              </span>
              <h3 className="mt-5 pr-16 font-display text-xl font-bold">
                {product.title}
              </h3>
              <p className="mt-2 font-display text-3xl font-bold text-brand-gold">
                {product.priceLabel}
              </p>
              <p className="mt-3 min-h-12 text-sm leading-6 text-white/45">
                {product.purpose}
              </p>
              <ul className="mt-5 space-y-3 text-sm text-white/65">
                {product.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-center gap-2.5">
                    {social ? (
                      <Sparkles size={14} className="shrink-0 text-violet-200" />
                    ) : (
                      <Check size={15} className="shrink-0 text-brand-gold" />
                    )}
                    {benefit}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={!paymentsEnabled || selected !== null}
                data-memory-product={product.id}
                data-download-url={downloadUrl}
                data-social-image-url={socialImageUrl}
                onClick={() => void select(productId)}
                className={`${buttonClass} disabled:cursor-not-allowed disabled:opacity-75`}
              >
                {selected === productId ? (
                  <LoaderCircle className="animate-spin" size={16} />
                ) : (
                  <Icon size={16} />
                )}
                {selected === productId ? "Opening secure checkout..." : product.cta}
              </button>
            </article>
          );
        },
      )}
      {error ? (
        <p className="text-center text-sm text-rose-300 md:col-span-2" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
