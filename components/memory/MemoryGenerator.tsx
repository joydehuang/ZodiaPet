"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";

const stages = [
  "Preparing your companion...",
  "Opening a magical doorway...",
  "Your memory is forming...",
  "Almost ready...",
];

const particles = Array.from({ length: 22 }, (_, index) => ({
  id: index,
  left: (index * 41 + 7) % 96,
  top: (index * 59 + 11) % 92,
  delay: (index % 8) * 0.24,
}));

export function MemoryGenerator({ companionName }: { companionName?: string }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (stage >= stages.length - 1) return;
    const timer = window.setTimeout(() => setStage((value) => value + 1), 1800);
    return () => window.clearTimeout(timer);
  }, [stage]);

  return (
    <section className="relative grid min-h-[620px] place-items-center overflow-hidden px-5 text-center">
      <motion.div
        aria-hidden
        className="absolute size-[430px] rounded-full bg-[radial-gradient(circle,rgba(108,74,182,.62),rgba(59,130,246,.16)_48%,transparent_72%)] blur-2xl"
        animate={{ scale: [0.88, 1.12, 0.88], rotate: 360, opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      />
      {particles.map((particle) => (
        <motion.i
          key={particle.id}
          aria-hidden
          className="absolute size-1 rounded-full bg-brand-gold shadow-[0_0_12px_#FFD76A]"
          style={{ left: `${particle.left}%`, top: `${particle.top}%` }}
          animate={{ y: [18, -58], opacity: [0, 1, 0], scale: [0.5, 1.4, 0.6] }}
          transition={{ duration: 4.5, delay: particle.delay, repeat: Infinity }}
        />
      ))}
      <div className="relative z-10 max-w-xl">
        <motion.div
          className="mx-auto grid size-32 place-items-center rounded-full border border-brand-gold/30 bg-brand-purple/20 text-brand-gold shadow-[0_0_100px_rgba(108,74,182,.7)]"
          animate={{ scale: [0.92, 1.08, 0.92], rotate: [0, 10, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <Sparkles size={44} />
        </motion.div>
        <p className="mt-8 text-xs font-bold uppercase tracking-[.22em] text-brand-gold/70">
          Creating your memory...
        </p>
        <AnimatePresence mode="wait">
          <motion.h1
            key={stage}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            className="mt-4 font-display text-3xl font-bold sm:text-4xl"
          >
            {stages[stage]}
          </motion.h1>
        </AnimatePresence>
        {companionName && (
          <p className="mt-4 text-sm text-white/40">
            You and {companionName} are stepping into a new world together.
          </p>
        )}
        <div className="mx-auto mt-8 flex w-64 gap-2">
          {stages.map((_, index) => (
            <span
              key={index}
              className={`h-1 flex-1 rounded-full transition duration-500 ${
                index <= stage
                  ? "bg-brand-gold shadow-[0_0_12px_rgba(255,215,106,.65)]"
                  : "bg-white/10"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
