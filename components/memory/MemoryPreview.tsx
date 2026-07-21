"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { getImageFormat, ImageFormat } from "@/lib/image/image-formats";
import { SCENES, SceneType } from "@/lib/memory";
import { MemoryOfferOptions } from "@/components/memory/MemoryOfferOptions";
import { FreeMemoryUnlock } from "@/components/memory/FreeMemoryUnlock";
import { MemoryUnlockedPanel } from "@/components/memory/MemoryUnlockedPanel";

export function MemoryPreview({
  imageUrl,
  memoryId,
  downloadUrl,
  companionName,
  scene,
  formName,
  formSymbol,
  zodiac,
  format,
  hdUnlocked,
  paymentsEnabled,
  freeUnlockMode,
}: {
  imageUrl: string;
  memoryId: string;
  downloadUrl: string;
  companionName: string;
  scene: SceneType;
  formName?: string;
  formSymbol?: string;
  zodiac?: string;
  format: ImageFormat;
  hdUnlocked: boolean;
  paymentsEnabled: boolean;
  freeUnlockMode: boolean;
}) {
  const sceneName = SCENES[scene]?.name || "Magical Adventure";
  const outputFormat = getImageFormat(format);
  const [rewardUnlocked, setRewardUnlocked] = useState(false);
  const unlocked = hdUnlocked || rewardUnlocked;
  const originalUrl = `/api/memories/${encodeURIComponent(memoryId)}/original`;
  const displayedImageUrl = unlocked ? originalUrl : imageUrl;

  return (
    <div className="mx-auto max-w-4xl">
      <header className="text-center">
        <div className="magic-pill"><Sparkles size={13} /> A memory awakened</div>
        <h1 className="mt-5 font-display text-4xl font-bold sm:text-6xl">
          Your First Adventure Is Ready ✨
        </h1>
        <p className="mt-4 text-white/45">
          You and {companionName} · {sceneName}
        </p>
        {formName && (
          <p className="mt-3 text-xs font-bold uppercase tracking-[.16em] text-brand-gold/70">
            {zodiac ? `${zodiac} · ` : ""}Star Form: {formSymbol} {formName}
          </p>
        )}
      </header>

      <section className="reveal-card relative mx-auto mt-10 overflow-hidden p-3 sm:p-4">
        <img
          src={displayedImageUrl}
          alt={`Magical memory with ${companionName}`}
          className="mx-auto w-full max-w-3xl rounded-[1.6rem] object-contain"
          style={{ aspectRatio: `${outputFormat.width} / ${outputFormat.height}` }}
        />
        <div className="pointer-events-none absolute inset-x-4 bottom-4 h-32 rounded-b-[1.6rem] bg-gradient-to-t from-brand-cosmic/80 to-transparent" />
        <span className="absolute bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-brand-cosmic/70 px-4 py-2 text-xs font-semibold backdrop-blur-lg">
          Preview · You + {companionName}
        </span>
      </section>

      {unlocked ? (
        <MemoryUnlockedPanel
          memoryId={memoryId}
          companionName={companionName}
          downloadUrl={downloadUrl}
          imageUrl={originalUrl}
        />
      ) : freeUnlockMode ? (
        <FreeMemoryUnlock
          memoryId={memoryId}
          companionName={companionName}
          onUnlocked={() => setRewardUnlocked(true)}
        />
      ) : (
        <section className="memory-panel mx-auto mt-8 max-w-4xl p-7 text-center sm:p-9">
          <Sparkles className="mx-auto text-brand-gold" size={26} />
          <h2 className="mt-4 font-display text-3xl font-bold">
            Choose How Your Adventure Lives On ✨
          </h2>
          <p className="mx-auto mt-3 max-w-lg leading-7 text-white/48">
            Share your story with the world, or keep your first chapter with {companionName} forever.
          </p>
          <MemoryOfferOptions
            memoryId={memoryId}
            companionName={companionName}
            paymentsEnabled={paymentsEnabled}
            downloadUrl={downloadUrl}
            socialImageUrl={originalUrl}
          />
        </section>
      )}
    </div>
  );
}
