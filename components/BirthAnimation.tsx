"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";

const stages = [
  "Reading your cosmic energy...",
  "Searching the stars for your companion...",
  "A magical bond is forming...",
  "Someone is waiting for you...",
  "Your companion is arriving...",
];

const particles = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  left: (index * 47 + 9) % 96,
  top: (index * 67 + 13) % 92,
  delay: (index % 7) * 0.22,
}));

export function BirthAnimation({ onComplete }: { onComplete: () => void }) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (stage >= stages.length - 1) {
      const timer = window.setTimeout(onComplete, 1100);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setStage((value) => value + 1), 1250);
    return () => window.clearTimeout(timer);
  }, [stage, onComplete]);

  return (
    <div className="relative grid min-h-[620px] place-items-center overflow-hidden px-5 text-center">
      <motion.div
        className="absolute size-[420px] rounded-full bg-[radial-gradient(circle,rgba(108,74,182,.58),rgba(59,130,246,.16)_48%,transparent_72%)] blur-2xl"
        animate={{ scale: [0.88, 1.12, 0.88], rotate: 360, opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
      />
      {particles.map((particle) => (
        <motion.i
          key={particle.id}
          className="absolute size-1 rounded-full bg-brand-gold shadow-[0_0_12px_#FFD76A]"
          style={{ left: `${particle.left}%`, top: `${particle.top}%` }}
          animate={{ y: [15, -55], opacity: [0, 1, 0], scale: [0.6, 1.4, 0.6] }}
          transition={{ duration: 4.2, delay: particle.delay, repeat: Infinity }}
        />
      ))}
      <div className="relative z-10">
        <motion.div
          className="mx-auto grid size-28 place-items-center rounded-full border border-brand-gold/25 bg-brand-purple/15 text-brand-gold shadow-[0_0_90px_rgba(108,74,182,.6)]"
          animate={{ scale: [0.92, 1.08, 0.92], rotate: [0, 8, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        >
          <Sparkles size={40} />
        </motion.div>
        <AnimatePresence mode="wait">
          <motion.h1
            key={stage}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            className="mt-10 font-display text-3xl font-bold sm:text-4xl"
          >
            {stages[stage]}
          </motion.h1>
        </AnimatePresence>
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
    </div>
  );
}
