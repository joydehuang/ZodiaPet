"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Image as ImageIcon,
  Film,
  LoaderCircle,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { MemoryOfferOptions } from "@/components/memory/MemoryOfferOptions";
import { FreeMemoryUnlock } from "@/components/memory/FreeMemoryUnlock";
import { MemoryUnlockedPanel } from "@/components/memory/MemoryUnlockedPanel";
import { SCENES } from "@/lib/memory";
import { PublicAiMemory } from "@/lib/memories/types";
import { getImageFormat } from "@/lib/image/image-formats";
import { MemoryVideoGenerator } from "@/components/memory/MemoryVideoGenerator";
import { VideoFrameDownloadOffer } from "@/components/memory/VideoFrameDownloadOffer";

type GenerationFailure = {
  code: string;
  message: string;
  retryable: boolean;
};

function parseFailure(value: unknown): GenerationFailure {
  if (value && typeof value === "object") {
    const candidate = value as Partial<GenerationFailure>;
    if (typeof candidate.message === "string") {
      return {
        code: typeof candidate.code === "string" ? candidate.code : "generation_failed",
        message: candidate.message,
        retryable: candidate.retryable !== false,
      };
    }
  }
  if (typeof value === "string") {
    return { code: "generation_failed", message: value, retryable: true };
  }
  return {
    code: "generation_failed",
    message:
      "We couldn't create your memory this time. Please wait a moment and try again.",
    retryable: true,
  };
}

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const [memory, setMemory] = useState<PublicAiMemory | null>(null);
  const [failure, setFailure] = useState<GenerationFailure | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch(`/api/memories?id=${encodeURIComponent(id)}`, {
          cache: "no-store",
        });
        const value = await response.json();
        if (!response.ok) {
          throw new Error(
            typeof value?.error === "string"
              ? value.error
              : `Could not load memory (HTTP ${response.status}).`,
          );
        }
        if (active) {
          setMemory(value);
          if (value.status === "completed") setFailure(null);
        }
      } catch (reason) {
        if (active) {
          setFailure({
            code: "memory_load_failed",
            message:
              reason instanceof Error
                ? reason.message
                : "Could not load this memory.",
            retryable: true,
          });
        }
      }
    }
    load();
    const timer = window.setInterval(load, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [id]);

  const runGeneration = useCallback(async () => {
    setFailure(null);
    setSubmitting(true);
    setMemory((current) =>
      current
        ? { ...current, status: "generating", error_message: undefined }
        : current,
    );

    try {
      const response = await fetch("/api/generate-memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memoryId: id }),
      });
      const value = await response.json();
      if (!response.ok) {
        setFailure(parseFailure(value.error));
        return;
      }
      setMemory(value);
    } catch {
      setFailure({
        code: "network_error",
        message:
          "We couldn't reach the image studio. Check your connection and try again.",
        retryable: true,
      });
    } finally {
      setSubmitting(false);
    }
  }, [id]);

  useEffect(() => {
    if (!memory || memory.status !== "created" || started.current) return;
    started.current = true;
    void runGeneration();
  }, [memory, runGeneration]);

  const persistedFailure =
    memory?.status === "failed"
      ? {
          code: "generation_failed",
          message:
            memory.error_message ||
            "We couldn't create your memory this time. Please try again.",
          retryable: true,
        }
      : null;
  const visibleFailure = failure || persistedFailure;
  const failed = Boolean(visibleFailure);
  const done = memory?.status === "completed";
  const mediaType = memory?.media_type === "video" ? "video" : "photo";
  const outputFormat = getImageFormat(memory?.format);
  const displayImageUrl = memory?.hd_unlocked
    ? memory.hd_image_url || memory.preview_image_url || memory.result_image_url
    : memory?.preview_image_url || memory?.result_image_url;

  return (
    <main className="reveal-world min-h-screen pb-20">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <span className="text-xs uppercase tracking-widest text-brand-gold">
          AI Memory
        </span>
      </nav>

      <div className="mx-auto max-w-4xl px-5 py-12">
        <header className="text-center">
          <div className="magic-pill">
            <Sparkles size={13} />
            {done ? "A memory awakened" : "Creating a little magic"}
          </div>
          <h1 className="mt-5 font-display text-4xl font-bold sm:text-5xl">
            {done
              ? `You and ${memory?.pet_name} ✨`
              : failed
                ? "The spell needs another try"
                : "Your memory is taking shape..."}
          </h1>
          <p className="mt-3 text-white/45">
            {memory && SCENES[memory.scene]?.name}
          </p>
        </header>

        <section className="reveal-card relative mx-auto mt-10 overflow-hidden p-3 sm:p-4">
          {done && displayImageUrl ? (
            <>
              <img
                src={displayImageUrl}
                alt={`AI memory with ${memory.pet_name}`}
                className="mx-auto w-full max-w-3xl rounded-[1.6rem] object-contain"
                style={{ aspectRatio: `${outputFormat.width} / ${outputFormat.height}` }}
              />
              {mediaType === "video" ? (
                <>
                  <span className="absolute bottom-8 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-brand-cosmic/75 px-4 py-2 text-xs font-semibold backdrop-blur-lg">
                    <Film size={13} /> Video opening frame
                  </span>
                </>
              ) : null}
            </>
          ) : (
            <div
              className="grid max-h-[760px] place-items-center rounded-[1.6rem] bg-gradient-to-br from-brand-purple/10 to-brand-cosmic text-center"
              style={{ aspectRatio: `${outputFormat.width} / ${outputFormat.height}` }}
            >
              <div>
                {failed ? (
                  <ImageIcon className="mx-auto text-rose-300" size={42} />
                ) : (
                  <LoaderCircle
                    className="mx-auto animate-spin text-violet-300"
                    size={46}
                  />
                )}
                <p className="mt-5 font-display text-xl font-bold">
                  {failed ? "Generation paused" : "The image studio is painting your scene"}
                </p>
                <p className="mx-auto mt-2 max-w-md px-5 text-sm leading-6 text-white/40">
                  {visibleFailure?.message ||
                    "This can take one or two minutes. Keep this page open."}
                </p>
              </div>
            </div>
          )}
        </section>
        {done &&
        mediaType === "video" &&
        memory &&
        !memory.video_unlocked ? (
          <>
            <p className="mx-auto mt-3 max-w-xl text-center text-xs leading-5 text-white/35">
              This watermarked HD opening frame was created from your selected photo. No video model is called until you unlock the five-second video.
            </p>
            {!memory.hd_unlocked ? (
              <VideoFrameDownloadOffer
                memoryId={memory.id}
                paymentsEnabled={memory.payments_enabled}
              />
            ) : null}
          </>
        ) : null}

        {done &&
        displayImageUrl &&
        memory.hd_unlocked ? (
          <MemoryUnlockedPanel
            memoryId={memory.id}
            companionName={memory.pet_name}
            downloadUrl={`/api/memories/${encodeURIComponent(memory.id)}/download`}
            imageUrl={`/api/memories/${encodeURIComponent(memory.id)}/original`}
            freeUnlockMode={memory.free_unlock_mode}
          />
        ) : done &&
          displayImageUrl &&
          mediaType === "photo" &&
          memory.free_unlock_mode ? (
          <FreeMemoryUnlock
            memoryId={memory.id}
            companionName={memory.pet_name}
            onUnlocked={setMemory}
          />
        ) : null}

        {done && displayImageUrl && !memory.free_unlock_mode ? (
          <section className="memory-panel mx-auto mt-8 max-w-4xl p-7 text-center sm:p-9">
            <Sparkles className="mx-auto text-brand-gold" size={26} />
            <h2 className="mt-4 font-display text-3xl font-bold">
              {mediaType === "photo"
                ? "Keep Your Magical Photo Memory"
                : "Bring Your Companion To Life"}
            </h2>
            <p className="mx-auto mt-3 max-w-lg leading-7 text-white/48">
              {mediaType === "photo"
                ? `Keep this first chapter with ${memory.pet_name} in full resolution.`
                : `Turn this moment with ${memory.pet_name} into a five-second cinematic video.`}
            </p>
            <MemoryOfferOptions
              memoryId={memory.id}
              companionName={memory.pet_name}
              mediaType={mediaType}
              paymentsEnabled={memory.payments_enabled}
              downloadUrl={`/api/memories/${encodeURIComponent(memory.id)}/download`}
              socialImageUrl={displayImageUrl}
              imageUnlocked={memory.hd_unlocked}
              videoUnlocked={memory.video_unlocked}
            />
          </section>
        ) : null}

        {done &&
        memory &&
        mediaType === "video" &&
        (memory.free_unlock_mode || memory.video_unlocked) ? (
          <MemoryVideoGenerator
            memoryId={memory.id}
            companionName={memory.pet_name}
            initial={{
              video_status: memory.video_status,
              video_url: memory.video_url,
              video_error_message: memory.video_error_message,
            }}
            freeUnlockMode={memory.free_unlock_mode}
          />
        ) : null}

        {failed && memory && (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {visibleFailure?.retryable && (
              <button
                onClick={() => void runGeneration()}
                disabled={submitting}
                className="magic-button disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  className={submitting ? "animate-spin" : ""}
                  size={17}
                />
                {submitting ? "Trying again..." : "Try again"}
              </button>
            )}
            {visibleFailure?.code === "content_rejected" && (
              <Link
                href={`/memory/create?petId=${memory.pet_id}`}
                className="magic-button"
              >
                Choose another photo
              </Link>
            )}
          </div>
        )}

        {memory && (
          <p className="mt-8 text-center text-sm text-white/35">
            <Link
              href={`/pet/${memory.pet_id}`}
              className="hover:text-violet-200"
            >
              Return to {memory.pet_name} →
            </Link>
          </p>
        )}
      </div>
    </main>
  );
}
