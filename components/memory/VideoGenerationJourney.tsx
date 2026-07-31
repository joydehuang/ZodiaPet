"use client";

import { useEffect, useState } from "react";
import { Film, Sparkles } from "lucide-react";
import type { PublicAiMemory } from "@/lib/memories/types";

type VideoStatus = PublicAiMemory["video_status"];

type Stage = {
  progress: number;
  title: string;
  description: string;
  remaining: string;
};

function runningStage(elapsedSeconds: number): Stage {
  if (elapsedSeconds < 20) {
    return {
      progress: 25,
      title: "Preparing your memory...",
      description: "Getting your companion ready for animation.",
      remaining: "About 90 seconds",
    };
  }
  if (elapsedSeconds < 45) {
    return {
      progress: 50,
      title: "Adding magical movement...",
      description: "Animating your companion and the world around you.",
      remaining: "About 60 seconds",
    };
  }
  if (elapsedSeconds < 75) {
    return {
      progress: 75,
      title: "Creating cinematic effects...",
      description: "Adding the final touches of magic.",
      remaining: "About 30 seconds",
    };
  }
  return {
    progress: 90,
    title: "Almost ready...",
    description: "Your companion is coming alive.",
    remaining: "Less than 20 seconds",
  };
}

export function VideoGenerationJourney({
  status,
  companionName,
  compact = false,
}: {
  status: VideoStatus;
  companionName: string;
  compact?: boolean;
}) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (status !== "running") {
      setElapsedSeconds(0);
      return;
    }
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const queued = status === "queued";
  const failed = status === "failed";
  const stage: Stage = queued
    ? {
        progress: 10,
        title: "Your magical moment is in line ✨",
        description: `${companionName} is preparing to bring this memory to life.`,
        remaining: "Usually less than 2 minutes",
      }
    : runningStage(elapsedSeconds);

  if (failed) {
    return (
      <div className="text-center">
        <Sparkles className="mx-auto text-rose-200" size={30} />
        <h3 className="mt-4 font-display text-2xl font-bold">
          Your memory needs another try ✨
        </h3>
        <p className="mt-3 leading-7 text-white/48">
          The magic was interrupted.
          <br />
          Let&apos;s create it again.
        </p>
      </div>
    );
  }

  return (
    <div className={`mx-auto w-full text-center ${compact ? "max-w-xl px-5" : "max-w-2xl"}`}>
      <div className="relative mx-auto grid size-16 place-items-center rounded-full border border-violet-200/20 bg-violet-300/10 text-violet-100 shadow-[0_0_45px_rgba(167,139,250,.18)]">
        <Film size={25} />
        <Sparkles className="absolute -right-2 -top-2 text-brand-gold" size={17} />
      </div>
      <p className="mt-5 text-[10px] font-bold uppercase tracking-[.2em] text-brand-gold/60">
        {queued ? "Waiting for the video studio..." : "Creating your five-second video ✨"}
      </p>
      <h3 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
        {stage.title}
      </h3>
      <p className="mx-auto mt-3 max-w-lg leading-7 text-white/48">
        {stage.description}
      </p>

      <div className="mx-auto mt-7 max-w-lg">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-violet-100">{stage.progress}%</span>
          <span className="text-white/30">Estimated progress</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-300 to-brand-gold shadow-[0_0_18px_rgba(255,215,106,.38)] transition-all duration-1000"
            style={{ width: `${stage.progress}%` }}
          />
        </div>
        <div className="mt-4 rounded-2xl border border-white/8 bg-white/[.025] px-4 py-3">
          <p className="text-[9px] font-bold uppercase tracking-[.16em] text-white/25">
            Estimated remaining time
          </p>
          <p className="mt-1 text-sm text-white/60">{stage.remaining}</p>
        </div>
      </div>
    </div>
  );
}
