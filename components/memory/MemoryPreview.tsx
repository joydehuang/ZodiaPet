"use client";

import { useState } from "react";
import { Film, Sparkles } from "lucide-react";
import { getImageFormat, ImageFormat } from "@/lib/image/image-formats";
import { MemoryMediaType, SCENES, SceneType } from "@/lib/memory";
import { MemoryOfferOptions } from "@/components/memory/MemoryOfferOptions";
import { FreeMemoryUnlock } from "@/components/memory/FreeMemoryUnlock";
import { MemoryUnlockedPanel } from "@/components/memory/MemoryUnlockedPanel";
import { MemoryVideoGenerator } from "@/components/memory/MemoryVideoGenerator";
import { VideoFrameDownloadOffer } from "@/components/memory/VideoFrameDownloadOffer";
import type { PublicAiMemory } from "@/lib/memories/types";

export function MemoryPreview({
  imageUrl,
  memoryId,
  downloadUrl,
  companionName,
  scene,
  mediaType,
  formName,
  formSymbol,
  zodiac,
  format,
  hdUnlocked,
  paymentsEnabled,
  freeUnlockMode,
  video,
}: {
  imageUrl: string;
  memoryId: string;
  downloadUrl: string;
  companionName: string;
  scene: SceneType;
  mediaType: MemoryMediaType;
  formName?: string;
  formSymbol?: string;
  zodiac?: string;
  format: ImageFormat;
  hdUnlocked: boolean;
  paymentsEnabled: boolean;
  freeUnlockMode: boolean;
  video: Pick<
    PublicAiMemory,
    "video_status" | "video_url" | "video_error_message"
  > & { video_unlocked?: boolean };
}) {
  const sceneName = SCENES[scene]?.name || "Magical Adventure";
  const outputFormat = getImageFormat(format);
  const [rewardUnlocked, setRewardUnlocked] = useState(false);
  const imageUnlocked = hdUnlocked || rewardUnlocked;
  const originalUrl = `/api/memories/${encodeURIComponent(memoryId)}/original`;
  const displayedImageUrl = imageUnlocked ? originalUrl : imageUrl;

  return (
    <div className="mx-auto max-w-4xl">
      <header className="text-center">
        <div className="magic-pill">
          <Sparkles size={13} /> A memory awakened
        </div>
        <h1 className="mt-5 font-display text-4xl font-bold sm:text-6xl">
          Your First Adventure Is Ready ✨
        </h1>
        <p className="mt-4 text-white/45">
          You and {companionName} · {sceneName}
        </p>
        {formName ? (
          <p className="mt-3 text-xs font-bold uppercase tracking-[.16em] text-brand-gold/70">
            {zodiac ? `${zodiac} · ` : ""}Star Form: {formSymbol} {formName}
          </p>
        ) : null}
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
          {mediaType === "video" ? (
            <span className="inline-flex items-center gap-2">
              <Film size={13} /> Video opening frame · You + {companionName}
            </span>
          ) : (
            <>Photo preview · You + {companionName}</>
          )}
        </span>
      </section>
      {mediaType === "video" && !video.video_unlocked ? (
        <>
          <p className="mx-auto mt-3 max-w-xl text-center text-xs leading-5 text-white/35">
            This watermarked HD opening frame was created from your selected photo. No video model is called until you unlock the five-second video.
          </p>
          {!imageUnlocked ? (
            <VideoFrameDownloadOffer
              memoryId={memoryId}
              paymentsEnabled={paymentsEnabled}
            />
          ) : null}
        </>
      ) : null}

      {imageUnlocked ? (
        <MemoryUnlockedPanel
          memoryId={memoryId}
          companionName={companionName}
          downloadUrl={downloadUrl}
          imageUrl={originalUrl}
          freeUnlockMode={freeUnlockMode}
        />
      ) : mediaType === "photo" && freeUnlockMode ? (
        <FreeMemoryUnlock
          memoryId={memoryId}
          companionName={companionName}
          onUnlocked={() => setRewardUnlocked(true)}
        />
      ) : null}

      {!freeUnlockMode ? (
        <section className="memory-panel mx-auto mt-8 max-w-4xl p-7 text-center sm:p-9">
          <Sparkles className="mx-auto text-brand-gold" size={26} />
          <h2 className="mt-4 font-display text-3xl font-bold">
            {mediaType === "photo"
              ? "Keep Your Magical Photo Memory"
              : "Bring Your Companion To Life"}
          </h2>
          <p className="mx-auto mt-3 max-w-lg leading-7 text-white/48">
            {mediaType === "photo"
              ? `Keep this first chapter with ${companionName} in full resolution.`
              : `Turn this moment with ${companionName} into a five-second cinematic video.`}
          </p>
          <MemoryOfferOptions
            memoryId={memoryId}
            companionName={companionName}
            mediaType={mediaType}
            paymentsEnabled={paymentsEnabled}
            downloadUrl={downloadUrl}
            socialImageUrl={displayedImageUrl}
            imageUnlocked={imageUnlocked}
            videoUnlocked={Boolean(video.video_unlocked)}
          />
        </section>
      ) : null}

      {mediaType === "video" && (freeUnlockMode || video.video_unlocked) ? (
        <MemoryVideoGenerator
          memoryId={memoryId}
          companionName={companionName}
          initial={video}
          freeUnlockMode={freeUnlockMode}
        />
      ) : null}
    </div>
  );
}
