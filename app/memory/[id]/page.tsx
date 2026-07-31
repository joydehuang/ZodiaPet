"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  Download,
  Film,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { getOrCreateMvpUserId } from "@/lib/companion-storage";
import type { PublicAiMemory } from "@/lib/memories/types";
import { SCENES } from "@/lib/memory";
import { SocialDownloadGate } from "@/components/memory/SocialDownloadGate";
import { SocialShare } from "@/components/SocialShare";
import { VideoGenerationJourney } from "@/components/memory/VideoGenerationJourney";

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

export default function MemoryDetailPage() {
  const params = useParams<{ id: string }>();
  const [memory, setMemory] = useState<PublicAiMemory | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/profile/memories/${encodeURIComponent(params.id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: getOrCreateMvpUserId() }),
    })
      .then(async (response) => {
        const value = await response.json();
        if (!response.ok) throw new Error(value.error || "Memory not found.");
        if (active) setMemory(value as PublicAiMemory);
      })
      .catch((reason) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Memory not found.");
        }
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  const video = memory?.media_type === "video";
  const videoBusy =
    video &&
    (memory?.video_status === "queued" || memory?.video_status === "running");
  const imageUrl = memory?.result_image_url || memory?.preview_image_url;

  useEffect(() => {
    if (!videoBusy) return;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(
          `/api/profile/memories/${encodeURIComponent(params.id)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: getOrCreateMvpUserId() }),
            cache: "no-store",
          },
        );
        const value = await response.json();
        if (!response.ok) throw new Error(value.error || "Memory not found.");
        if (active) {
          setMemory(value as PublicAiMemory);
          setError("");
        }
      } catch {
        // Keep the current magical stage visible through a transient poll error.
        // The next five-second poll will try again.
      }
    };
    const timer = window.setInterval(() => void poll(), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [params.id, videoBusy]);

  return (
    <main className="fantasy-world min-h-screen pb-24">
      <Navbar />
      <div className="relative z-10 mx-auto max-w-5xl px-5 pt-8 sm:px-8">
        <Link
          href="/profile"
          className="inline-flex items-center gap-2 text-sm font-bold text-white/45 transition hover:text-brand-gold"
        >
          <ArrowLeft size={15} /> Back to My Universe
        </Link>

        {!memory && !error ? (
          <div className="grid min-h-[600px] place-items-center text-center">
            <div>
              <LoaderCircle className="mx-auto animate-spin text-brand-gold" />
              <p className="mt-4 text-white/40">Opening this chapter...</p>
            </div>
          </div>
        ) : error ? (
          <section className="memory-panel mx-auto mt-16 max-w-xl p-9 text-center">
            <Sparkles className="mx-auto text-rose-200" />
            <h1 className="mt-5 font-display text-3xl font-bold">
              This memory is hidden among the stars
            </h1>
            <p className="mt-3 text-white/45">{error}</p>
          </section>
        ) : memory ? (
          <>
            <header className="mt-10 text-center">
              <div className="magic-pill">
                {video ? <Film size={13} /> : <Camera size={13} />}
                Magical {video ? "Video" : "Photo"} Memory
              </div>
              <h1 className="mt-5 font-display text-4xl font-bold sm:text-6xl">
                You and {memory.pet_name} ✨
              </h1>
              <p className="mt-3 text-white/42">
                {SCENES[memory.scene]?.name || "Magical Adventure"}
              </p>
            </header>

            <section className="reveal-card relative mx-auto mt-10 overflow-hidden p-3 sm:p-4">
              <SocialShare
                title={`${memory.pet_name}'s magical ${video ? "video" : "photo"} memory`}
                text={`A magical ZodiaPet ${video ? "video adventure" : "moment"} with ${memory.pet_name}.`}
                url={`/memory/${encodeURIComponent(memory.id)}`}
                imageUrl={!video ? imageUrl || undefined : undefined}
                memoryId={memory.id}
                companionName={memory.pet_name}
                includeVideoChannels={video}
                label="Share"
                className="absolute right-6 top-6 z-20 h-10 border-white/15 bg-brand-cosmic/75 px-4 text-xs backdrop-blur-md"
              />
              {video && memory.video_status === "succeeded" && memory.video_url ? (
                <video
                  src={memory.video_url}
                  controls
                  autoPlay
                  playsInline
                  className="mx-auto max-h-[760px] w-full rounded-[1.6rem] bg-black"
                />
              ) : video ? (
                <div className="grid min-h-[520px] place-items-center rounded-[1.6rem] bg-[radial-gradient(circle_at_50%_50%,rgba(139,92,246,.18),transparent_55%)] py-10 text-center">
                  <VideoGenerationJourney
                    status={memory.video_status}
                    companionName={memory.pet_name}
                    compact
                  />
                </div>
              ) : imageUrl ? (
                <div className="relative">
                  <img
                    src={imageUrl}
                    alt={`Memory with ${memory.pet_name}`}
                    className="mx-auto max-h-[760px] w-full rounded-[1.6rem] object-contain"
                  />
                </div>
              ) : (
                <div className="grid aspect-[4/5] place-items-center">
                  <Sparkles className="text-brand-gold/40" />
                </div>
              )}
            </section>

            <section className="memory-panel mx-auto mt-8 grid gap-7 p-7 sm:grid-cols-[1fr_auto] sm:items-center sm:p-9">
              <dl className="grid grid-cols-2 gap-5 sm:grid-cols-3">
                <Info label="Created with" value={memory.pet_name} />
                <Info label="Scene" value={SCENES[memory.scene]?.name || memory.scene} />
                <Info label="Created" value={dateLabel(memory.created_at)} />
              </dl>
              <div className="flex flex-wrap gap-3">
                {video &&
                memory.video_status === "succeeded" &&
                memory.video_unlocked ? (
                  memory.free_unlock_mode ? (
                    <SocialDownloadGate
                      memoryId={memory.id}
                      companionName={memory.pet_name}
                      kind="video"
                      downloadHref={`/api/video-download?memoryId=${encodeURIComponent(memory.id)}`}
                      downloadLabel="Download Video"
                    />
                  ) : (
                    <a
                      href={`/api/video-download?memoryId=${encodeURIComponent(memory.id)}`}
                      className="magic-button"
                    >
                      <Download size={16} /> Download Video
                    </a>
                  )
                ) : !video && memory.hd_unlocked ? (
                  memory.free_unlock_mode ? (
                    <SocialDownloadGate
                      memoryId={memory.id}
                      companionName={memory.pet_name}
                      kind="photo"
                      downloadHref={`/api/memories/${encodeURIComponent(memory.id)}/download`}
                      downloadLabel="Download Photo"
                      imageUrl={imageUrl || undefined}
                    />
                  ) : (
                    <a
                      href={`/api/memories/${encodeURIComponent(memory.id)}/download`}
                      className="magic-button"
                    >
                      <Download size={16} /> Download Photo
                    </a>
                  )
                ) : (
                  <Link
                    href={`/memory/result?id=${encodeURIComponent(memory.id)}`}
                    className="magic-button"
                  >
                    Open Memory
                  </Link>
                )}
              </div>
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[9px] font-bold uppercase tracking-[.17em] text-white/25">
        {label}
      </dt>
      <dd className="mt-2 text-sm text-white/70">{value}</dd>
    </div>
  );
}
