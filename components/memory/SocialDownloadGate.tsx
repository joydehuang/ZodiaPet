"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { SocialShare } from "@/components/SocialShare";

export function SocialDownloadGate({
  memoryId,
  companionName,
  kind,
  downloadHref,
  downloadLabel,
  shareUrl,
  imageUrl,
}: {
  memoryId: string;
  companionName: string;
  kind: "photo" | "video";
  downloadHref: string;
  downloadLabel: string;
  shareUrl?: string;
  imageUrl?: string;
}) {
  const storageKey = `zodiapet-social-download:${memoryId}:${kind}`;
  const [shared, setShared] = useState(false);

  useEffect(() => {
    setShared(localStorage.getItem(storageKey) === "unlocked");
  }, [storageKey]);

  function unlock() {
    localStorage.setItem(storageKey, "unlocked");
    setShared(true);
  }

  if (shared) {
    return (
      <a href={downloadHref} className="magic-button">
        <Download size={17} /> {downloadLabel}
      </a>
    );
  }

  return (
    <div className="text-center">
      <SocialShare
        title={`${companionName}'s magical ZodiaPet ${kind} memory`}
        text={`I created a magical ${kind} memory with ${companionName}, my ZodiaPet companion!`}
        url={shareUrl || `/memory/${encodeURIComponent(memoryId)}`}
        imageUrl={imageUrl}
        memoryId={memoryId}
        companionName={companionName}
        includeVideoChannels={kind === "video"}
        label="Share to Unlock Download"
        onShare={unlock}
        className="border-brand-gold/25 bg-brand-gold/10 text-brand-gold"
      />
      <p className="mt-2 text-[11px] text-white/30">
        Free downloads unlock after sharing your memory.
      </p>
    </div>
  );
}
