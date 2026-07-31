"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, ExternalLink, Share2, X } from "lucide-react";
import {
  MemoryEventName,
  SocialChannel,
  trackMemoryEvent,
} from "@/lib/analytics/memory-events";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  text: string;
  url?: string;
  imageUrl?: string;
  className?: string;
  label?: string;
  memoryId?: string;
  companionName?: string;
  onOpen?: () => void;
  onShare?: (channel: SocialChannel) => void;
  disabled?: boolean;
  includeVideoChannels?: boolean;
};

export function SocialShare({
  title,
  text,
  url,
  imageUrl,
  className,
  label = "Share",
  memoryId,
  companionName,
  onOpen,
  onShare,
  disabled = false,
  includeVideoChannels = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);

  function absolute(value?: string) {
    return new URL(value || window.location.href, window.location.origin).href;
  }

  const shareUrl = typeof window === "undefined" ? "" : absolute(url);
  const media = typeof window === "undefined" ? "" : absolute(imageUrl);

  function track(
    channel?: SocialChannel,
    event: MemoryEventName = "social_share",
  ) {
    trackMemoryEvent({
      event,
      memoryId,
      companion: companionName,
      channel,
    });
  }

  function popup(target: string, channel: SocialChannel) {
    track(channel);
    window.open(
      target,
      "zodiapet-share",
      "width=720,height=650,noopener,noreferrer",
    );
    onShare?.(channel);
  }

  async function copy(shouldTrack = true) {
    await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
    if (shouldTrack) track("copy_link");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
    if (shouldTrack) onShare?.("copy_link");
  }

  async function nativeShare() {
    track("native");
    if (navigator.share) {
      await navigator.share({ title, text, url: shareUrl });
      onShare?.("native");
    } else {
      await copy(false);
      onShare?.("native");
    }
  }

  async function instagram() {
    track("instagram");
    try {
      if (imageUrl && navigator.share && navigator.canShare) {
        const response = await fetch(media);
        const blob = await response.blob();
        const file = new File([blob], "zodiapet-memory.png", {
          type: blob.type || "image/png",
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title, text });
          onShare?.("instagram");
          return;
        }
      }
      await copy(false);
      window.open(
        "https://www.instagram.com/",
        "_blank",
        "noopener,noreferrer",
      );
      onShare?.("instagram");
    } catch {
      await copy(false);
    }
  }

  async function copyAndOpen(target: string, channel: SocialChannel) {
    try {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
    } catch {
      // Opening the selected platform is still useful if clipboard access is denied.
    }
    track(channel);
    window.open(target, "_blank", "noopener,noreferrer");
    onShare?.(channel);
  }

  const items = [
    {
      name: "X",
      mark: "X",
      tone: "bg-black",
      action: () =>
        popup(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`,
          "x",
        ),
    },
    {
      name: "Facebook",
      mark: "f",
      tone: "bg-[#1877F2]",
      action: () =>
        popup(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
          "facebook",
        ),
    },
    {
      name: "Instagram",
      mark: "◎",
      tone: "bg-gradient-to-br from-[#833AB4] via-[#E1306C] to-[#FCAF45]",
      action: instagram,
    },
    ...(includeVideoChannels
      ? [
          {
            name: "TikTok",
            mark: "♪",
            tone: "bg-black",
            action: () =>
              void copyAndOpen("https://www.tiktok.com/upload", "tiktok"),
          },
          {
            name: "YouTube",
            mark: "▶",
            tone: "bg-[#FF0000]",
            action: () =>
              void copyAndOpen("https://studio.youtube.com/", "youtube"),
          },
        ]
      : []),
    {
      name: "Pinterest",
      mark: "P",
      tone: "bg-[#E60023]",
      action: () =>
        popup(
          `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(shareUrl)}&media=${encodeURIComponent(media)}&description=${encodeURIComponent(text)}`,
          "pinterest",
        ),
    },
    {
      name: "Reddit",
      mark: "r/",
      tone: "bg-[#FF4500]",
      action: () =>
        popup(
          `https://www.reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(title)}`,
          "reddit",
        ),
    },
  ];

  function openMenu() {
    onOpen?.();
    track(undefined, "share_menu_opened");
    setOpen(true);
  }

  return (
    <>
      <button
        onClick={openMenu}
        disabled={disabled}
        className={cn(
          "inline-flex h-14 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[.06] px-6 font-bold transition hover:border-brand-gold/30 hover:bg-white/10",
          "disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
      >
        <Share2 size={17} /> {label}
      </button>
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] grid place-items-end bg-brand-cosmic/75 p-4 backdrop-blur-md sm:place-items-center"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
            <motion.section
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              className="w-full max-w-md rounded-[2rem] border border-brand-gold/15 bg-[#111633] p-6 shadow-[0_30px_100px_rgba(0,0,0,.55)]"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.2em] text-brand-gold">
                    Share the magic
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-bold">
                    Where should this story go?
                  </h2>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close share menu"
                  className="grid size-9 place-items-center rounded-full bg-white/5 text-white/50"
                >
                  <X size={17} />
                </button>
              </div>
              <div
                className={`mt-6 grid gap-2 ${
                  includeVideoChannels ? "grid-cols-4 sm:grid-cols-7" : "grid-cols-5"
                }`}
              >
                {items.map((item) => (
                  <button
                    key={item.name}
                    onClick={item.action}
                    title={`Share to ${item.name}`}
                    className="group text-center"
                  >
                    <span
                      className={cn(
                        "mx-auto grid size-12 place-items-center rounded-2xl text-lg font-black text-white shadow-lg transition group-hover:-translate-y-1",
                        item.tone,
                      )}
                    >
                      {item.mark}
                    </span>
                    <span className="mt-2 block truncate text-[10px] text-white/40">
                      {item.name}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  onClick={nativeShare}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold"
                >
                  <ExternalLink size={15} /> More apps
                </button>
                <button
                  onClick={() => void copy()}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold"
                >
                  {copied ? (
                    <Check className="text-emerald-300" size={15} />
                  ) : (
                    <Copy size={15} />
                  )}
                  {copied ? "Copied" : "Copy link"}
                </button>
              </div>
              <p className="mt-4 text-center text-[11px] leading-5 text-white/30">
                Instagram image sharing uses the native share sheet on supported mobile devices.
              </p>
            </motion.section>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
