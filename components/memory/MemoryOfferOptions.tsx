"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Download,
  Film,
  LoaderCircle,
  Share2,
  Sparkles,
} from "lucide-react";
import { SocialShare } from "@/components/SocialShare";
import { trackMemoryEvent } from "@/lib/analytics/memory-events";
import {
  MEMORY_PRODUCTS,
  MemoryMediaType,
  MemoryProductId,
} from "@/lib/memory";

export function MemoryOfferOptions({
  memoryId,
  companionName,
  mediaType,
  paymentsEnabled,
  downloadUrl,
  socialImageUrl,
  imageUnlocked,
  videoUnlocked,
  onSelect,
}: {
  memoryId: string;
  companionName: string;
  mediaType: MemoryMediaType;
  paymentsEnabled: boolean;
  downloadUrl: string;
  socialImageUrl: string;
  imageUnlocked: boolean;
  videoUnlocked: boolean;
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

  async function checkout(product: MemoryProductId) {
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

  const normalProduct =
    mediaType === "photo" ? "foreverDownload" : "videoDownload";
  const socialProduct =
    mediaType === "photo" ? "socialShare" : "videoSocialShare";
  const unlocked = mediaType === "photo" ? imageUnlocked : videoUnlocked;
  const NormalIcon = mediaType === "photo" ? Download : Film;
  const normal = MEMORY_PRODUCTS[normalProduct];
  const social = MEMORY_PRODUCTS[socialProduct];
  const normalBenefits =
    mediaType === "photo"
      ? ["HD original image", "No watermark", "Download", "Saved forever"]
      : ["5-second AI video", "HD MP4 download", "No watermark", "Yours to keep"];
  const socialBenefits =
    mediaType === "photo"
      ? [
          "Share your magical memory",
          "Unlock early explorer reward",
          "Final price only $1.00",
        ]
      : [
          "Share your magical memory",
          "Unlock early explorer reward",
          "Final video price $2.99",
        ];

  return (
    <div className="mt-8 grid gap-4 text-left md:grid-cols-2">
      <article className="relative flex flex-col rounded-[1.8rem] border border-brand-gold/25 bg-brand-gold/[.065] p-6 shadow-[0_0_45px_rgba(255,215,106,.07)]">
        <span className="grid size-11 place-items-center rounded-2xl bg-brand-gold/10 text-brand-gold">
          <NormalIcon size={21} />
        </span>
        <h3 className="mt-5 font-display text-xl font-bold">
          {mediaType === "photo" ? "Keep My Memory" : "Generate Video"}
        </h3>
        <p className="mt-2 font-display text-3xl font-bold text-brand-gold">
          {normal.priceLabel}
        </p>
        <ul className="mt-5 flex-1 space-y-3 text-sm text-white/65">
          {normalBenefits.map((benefit) => (
            <li key={benefit} className="flex items-center gap-2.5">
              <Check size={15} className="shrink-0 text-brand-gold" />
              {benefit}
            </li>
          ))}
        </ul>
        <button
          type="button"
          disabled={!paymentsEnabled || selected !== null || unlocked}
          data-memory-product={normal.id}
          data-download-url={downloadUrl}
          onClick={() => void checkout(normalProduct)}
          className="mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-gold px-4 text-sm font-bold text-brand-cosmic transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {selected === normalProduct ? (
            <LoaderCircle className="animate-spin" size={16} />
          ) : (
            <NormalIcon size={16} />
          )}
          {unlocked
            ? "Already Unlocked"
            : selected === normalProduct
              ? "Opening secure checkout..."
              : normal.cta}
        </button>
      </article>

      <article className="relative flex flex-col rounded-[1.8rem] border border-violet-300/20 bg-violet-400/[.06] p-6">
        <span className="absolute right-4 top-4 rounded-full border border-violet-200/20 bg-violet-300/10 px-3 py-1 text-[9px] font-bold uppercase tracking-[.16em] text-violet-100">
          Early Explorer Reward ✨
        </span>
        <span className="grid size-11 place-items-center rounded-2xl bg-violet-300/10 text-violet-200">
          <Share2 size={21} />
        </span>
        <h3 className="mt-5 font-display text-xl font-bold">
          Share Socially · Pay {social.priceLabel}
        </h3>
        <p className="mt-2 font-display text-3xl font-bold text-violet-200">
          {social.priceLabel}
        </p>
        <ul className="mt-5 flex-1 space-y-3 text-sm text-white/65">
          {socialBenefits.map((benefit) => (
            <li key={benefit} className="flex items-center gap-2.5">
              <Sparkles size={14} className="shrink-0 text-violet-200" />
              {benefit}
            </li>
          ))}
        </ul>
        {selected === socialProduct ? (
          <button
            type="button"
            disabled
            className="mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-full border border-violet-200/20 bg-violet-300/10 px-4 text-sm font-bold text-violet-100 opacity-60"
          >
            <LoaderCircle className="animate-spin" size={16} />
            Opening secure checkout...
          </button>
        ) : (
          <SocialShare
            title={`${companionName}'s magical ZodiaPet adventure`}
            text={`I created a magical adventure with ${companionName}, my ZodiaPet companion!`}
            url={`/memory/result?id=${encodeURIComponent(memoryId)}`}
            imageUrl={socialImageUrl}
            memoryId={memoryId}
            companionName={companionName}
            label={unlocked ? "Already Unlocked" : `Share & Pay ${social.priceLabel}`}
            disabled={!paymentsEnabled || selected !== null || unlocked}
            includeVideoChannels={mediaType === "video"}
            onShare={() => void checkout(socialProduct)}
            className="mt-7 h-12 w-full border-violet-200/20 bg-violet-300/10 px-4 text-sm text-violet-100 hover:border-violet-200/30 hover:bg-violet-300/15"
          />
        )}
      </article>

      {error ? (
        <p className="text-center text-sm text-rose-300 md:col-span-2" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
