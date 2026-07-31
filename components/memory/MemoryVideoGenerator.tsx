"use client";

import { useEffect, useState } from "react";
import { Film, LoaderCircle, Play, RefreshCw } from "lucide-react";
import type { PublicAiMemory } from "@/lib/memories/types";
import { SocialDownloadGate } from "@/components/memory/SocialDownloadGate";

type VideoState = Pick<
  PublicAiMemory,
  "video_status" | "video_url" | "video_error_message"
>;

export function MemoryVideoGenerator({
  memoryId,
  companionName,
  initial,
  freeUnlockMode = false,
}: {
  memoryId: string;
  companionName: string;
  initial: VideoState;
  freeUnlockMode?: boolean;
}) {
  const [video, setVideo] = useState(initial);
  const [error, setError] = useState("");
  const busy = video.video_status === "queued" || video.video_status === "running";

  useEffect(() => {
    if (!busy) return;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(
          `/api/videos?memoryId=${encodeURIComponent(memoryId)}`,
          { cache: "no-store" },
        );
        const value = (await response.json()) as PublicAiMemory & { error?: string };
        if (!response.ok && response.status !== 202) {
          throw new Error(value.error || "Could not check the video.");
        }
        if (active) {
          setVideo(value);
          setError("");
        }
      } catch (reason) {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Could not check the video.");
        }
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [busy, memoryId]);

  async function generate() {
    setError("");
    setVideo((current) => ({ ...current, video_status: "queued" }));
    try {
      const response = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memoryId }),
      });
      const value = (await response.json()) as PublicAiMemory & { error?: string };
      if (!response.ok && response.status !== 202) {
        throw new Error(value.error || "Could not start video generation.");
      }
      setVideo(value);
    } catch (reason) {
      setVideo((current) => ({ ...current, video_status: "failed" }));
      setError(
        reason instanceof Error ? reason.message : "Could not start video generation.",
      );
    }
  }

  return (
    <section className="memory-panel mx-auto mt-8 max-w-4xl p-7 text-center sm:p-9">
      <Film className="mx-auto text-violet-200" size={28} />
      <h2 className="mt-4 font-display text-3xl font-bold">
        Bring This Memory to Life
      </h2>
      <p className="mx-auto mt-3 max-w-lg leading-7 text-white/48">
        Turn this moment with {companionName} into a five-second cinematic video.
      </p>

      {video.video_status === "succeeded" && video.video_url ? (
        <div className="mt-7">
          <video
            src={video.video_url}
            controls
            playsInline
            className="mx-auto max-h-[720px] w-full max-w-2xl rounded-2xl bg-black"
          />
          <div className="mt-5 flex justify-center">
            {freeUnlockMode ? (
              <SocialDownloadGate
                memoryId={memoryId}
                companionName={companionName}
                kind="video"
                downloadHref={`/api/video-download?memoryId=${encodeURIComponent(memoryId)}`}
                downloadLabel="Download Video"
                shareUrl={`/memory/${encodeURIComponent(memoryId)}`}
              />
            ) : (
              <a
                href={`/api/video-download?memoryId=${encodeURIComponent(memoryId)}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-gold px-6 text-sm font-bold text-brand-cosmic"
              >
                <Play size={15} /> Download Video
              </a>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void generate()}
          className="magic-button mt-7 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? (
            <LoaderCircle className="animate-spin" size={17} />
          ) : video.video_status === "failed" ? (
            <RefreshCw size={17} />
          ) : (
            <Film size={17} />
          )}
          {busy
            ? video.video_status === "queued"
              ? "Waiting for the video studio..."
              : "Animating your memory..."
            : video.video_status === "failed"
              ? "Try Video Again"
              : "Generate Memory Video"}
        </button>
      )}
      {(error || video.video_error_message) && video.video_status !== "succeeded" ? (
        <p className="mt-4 text-sm text-rose-300" role="alert">
          {error || video.video_error_message}
        </p>
      ) : null}
    </section>
  );
}
