"use client";

import { Download, Sparkles } from "lucide-react";
import { SocialShare } from "@/components/SocialShare";
import { MemoryFeedback } from "@/components/memory/MemoryFeedback";
import { SocialDownloadGate } from "@/components/memory/SocialDownloadGate";

export function MemoryUnlockedPanel({
  memoryId,
  companionName,
  downloadUrl,
  imageUrl,
  freeUnlockMode = false,
}: {
  memoryId: string;
  companionName: string;
  downloadUrl: string;
  imageUrl: string;
  freeUnlockMode?: boolean;
}) {
  return (
    <section className="memory-panel mx-auto mt-8 max-w-4xl p-7 text-center sm:p-9">
      <Sparkles className="mx-auto text-brand-gold" size={28} />
      <h2 className="mt-4 font-display text-3xl font-bold">
        Your Memory Has Been Unlocked ✨
      </h2>
      <p className="mx-auto mt-3 max-w-lg leading-7 text-white/48">
        Your first adventure with {companionName} is yours to keep and share.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {freeUnlockMode ? (
          <SocialDownloadGate
            memoryId={memoryId}
            companionName={companionName}
            kind="photo"
            downloadHref={downloadUrl}
            downloadLabel="Download Memory"
            imageUrl={imageUrl}
          />
        ) : (
          <a href={downloadUrl} className="magic-button">
            <Download size={17} /> Download Memory
          </a>
        )}
        {!freeUnlockMode ? <SocialShare
          title={`${companionName}'s magical ZodiaPet adventure`}
          text={`I created a magical adventure with ${companionName}, my ZodiaPet companion! ✨`}
          url={`/memory/result/${encodeURIComponent(memoryId)}`}
          imageUrl={imageUrl}
          memoryId={memoryId}
          companionName={companionName}
          label="Share Adventure"
        /> : null}
      </div>
      <MemoryFeedback memoryId={memoryId} />
    </section>
  );
}
