"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Gift, LoaderCircle, Sparkles, X } from "lucide-react";
import { trackMemoryEvent } from "@/lib/analytics/memory-events";
import { getOrCreateMvpUserId } from "@/lib/companion-storage";
import type { PublicAiMemory } from "@/lib/memories/types";

export function FreeMemoryUnlock({
  memoryId,
  companionName,
  onUnlocked,
}: {
  memoryId: string;
  companionName: string;
  onUnlocked: (memory: PublicAiMemory) => void;
}) {
  const [open, setOpen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState("");

  function showReward() {
    trackMemoryEvent({ event: "free_unlock_started", memoryId, companion: companionName });
    setOpen(true);
  }

  async function unlock() {
    if (unlocking) return;
    setUnlocking(true);
    setError("");
    try {
      const response = await fetch(
        `/api/memories/${encodeURIComponent(memoryId)}/free-unlock`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: getOrCreateMvpUserId() }),
        },
      );
      const value = await response.json();
      if (!response.ok) {
        throw new Error(value.error || "The reward could not be revealed.");
      }
      trackMemoryEvent({
        event: "free_unlock_completed",
        memoryId,
        companion: companionName,
      });
      setOpen(false);
      onUnlocked(value as PublicAiMemory);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The reward could not be revealed. Please try again.",
      );
    } finally {
      setUnlocking(false);
    }
  }

  return (
    <>
      <section className="memory-panel mx-auto mt-8 max-w-4xl overflow-hidden p-7 text-center sm:p-9">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl border border-brand-gold/20 bg-brand-gold/10 text-brand-gold shadow-[0_0_35px_rgba(255,215,106,.12)]">
          <Gift size={26} />
        </div>
        <p className="mt-5 text-xs font-bold uppercase tracking-[.18em] text-brand-gold/70">
          Early explorer reward
        </p>
        <h2 className="mt-3 font-display text-3xl font-bold">
          Keep Your First Adventure Forever ✨
        </h2>
        <p className="mx-auto mt-3 max-w-lg leading-7 text-white/48">
          Save your magical moment with {companionName} and carry your first chapter with you.
        </p>
        <button type="button" onClick={showReward} className="magic-button mt-7">
          <Sparkles size={17} /> Save My Memory
        </button>
      </section>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] grid place-items-end bg-brand-cosmic/80 p-4 backdrop-blur-md sm:place-items-center"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !unlocking) setOpen(false);
            }}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="lucky-star-title"
              initial={{ opacity: 0, y: 32, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              className="relative w-full max-w-lg overflow-hidden rounded-[2.3rem] border border-brand-gold/20 bg-[#111633] p-7 text-center shadow-[0_30px_100px_rgba(0,0,0,.6)] sm:p-10"
            >
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,215,106,.16),transparent_45%)]" />
              <button
                type="button"
                disabled={unlocking}
                onClick={() => setOpen(false)}
                aria-label="Close reward"
                className="absolute right-5 top-5 z-10 grid size-9 place-items-center rounded-full bg-white/5 text-white/45 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                <X size={17} />
              </button>
              <div className="relative">
                <div className="mx-auto grid size-20 place-items-center rounded-full border border-brand-gold/25 bg-brand-gold/10 text-4xl shadow-[0_0_55px_rgba(255,215,106,.2)]">
                  🎉
                </div>
                <h2 id="lucky-star-title" className="mt-6 font-display text-3xl font-bold sm:text-4xl">
                  Lucky Star Reward
                </h2>
                <div className="mx-auto mt-5 max-w-md space-y-3 leading-7 text-white/60">
                  <p className="font-bold text-white/85">Congratulations!</p>
                  <p>You are one of our early explorers.</p>
                  <p>
                    Your first Aria Memory has been unlocked for free ✨
                  </p>
                  <p className="text-sm text-white/40">
                    Thank you for helping us create the ZodiaPet universe.
                  </p>
                </div>
                {error ? (
                  <p role="alert" className="mt-5 text-sm text-rose-300">{error}</p>
                ) : null}
                <button
                  type="button"
                  disabled={unlocking}
                  onClick={() => void unlock()}
                  className="magic-button mt-7 w-full disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                >
                  {unlocking ? (
                    <LoaderCircle className="animate-spin" size={17} />
                  ) : (
                    <Sparkles size={17} />
                  )}
                  {unlocking ? "Revealing..." : "Reveal My Memory"}
                </button>
              </div>
            </motion.section>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
