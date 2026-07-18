"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { CompanionTemplate } from "@/data/companions";
import { CompanionImage } from "@/components/CompanionImage";

const mysteryStars = [
  { left: "18%", top: "22%", delay: 0 },
  { left: "76%", top: "18%", delay: 0.7 },
  { left: "84%", top: "67%", delay: 1.1 },
  { left: "24%", top: "76%", delay: 1.6 },
  { left: "52%", top: "10%", delay: 2.1 },
];

export function PetCard({
  companion,
  index = 0,
  compact = false,
}: {
  companion: CompanionTemplate;
  index?: number;
  compact?: boolean;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.06 }}
      className="group overflow-hidden rounded-[2rem] border border-white/10 bg-white/[.045] p-2 backdrop-blur-xl"
    >
      <CompanionImage
        companion={companion}
        className={`${compact ? "aspect-[4/5]" : "aspect-square"} rounded-[1.55rem] transition duration-500 group-hover:scale-[1.02]`}
      />
      <div className={compact ? "p-3" : "p-4"}>
        <p className={`${compact ? "text-[8px]" : "text-[10px]"} font-bold uppercase tracking-[.18em] text-brand-gold`}>
          {companion.species}
        </p>
        <h3 className={`mt-1 font-display font-bold ${compact ? "text-lg" : "text-2xl"}`}>
          {companion.name}
        </h3>
        {!compact && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {companion.traits.map((trait) => (
              <span
                key={trait}
                className="rounded-full bg-brand-purple/15 px-2.5 py-1 text-[10px] text-violet-100/65"
              >
                {trait}
              </span>
            ))}
          </div>
        )}
      </div>
    </motion.article>
  );
}

export function MysteryCompanionCard({
  index = 5,
  compact = false,
}: {
  index?: number;
  compact?: boolean;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.06 }}
      className="group overflow-hidden rounded-[2rem] border border-brand-gold/15 bg-white/[.045] p-2 backdrop-blur-xl"
    >
      <div
        className={`${compact ? "aspect-[4/5]" : "aspect-square"} relative isolate overflow-hidden rounded-[1.55rem] border border-white/[.06] bg-[radial-gradient(circle_at_50%_42%,rgba(108,74,182,.38),rgba(11,16,38,.88)_58%,#070a1a_100%)]`}
      >
        <div className="absolute inset-0 bg-[linear-gradient(135deg,transparent,rgba(255,215,106,.035),transparent)]" />
        {mysteryStars.map((star) => (
          <motion.i
            key={`${star.left}-${star.top}`}
            className="absolute size-1 rounded-full bg-brand-gold shadow-[0_0_10px_#FFD76A]"
            style={{ left: star.left, top: star.top }}
            animate={{ opacity: [0.2, 1, 0.2], scale: [0.7, 1.4, 0.7] }}
            transition={{ duration: 2.8, delay: star.delay, repeat: Infinity }}
          />
        ))}
        <motion.div
          className="absolute left-1/2 top-1/2 grid size-[62%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-dashed border-brand-gold/35 shadow-[0_0_45px_rgba(108,74,182,.35)]"
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        >
          <div className="size-[78%] rounded-full border border-violet-300/25" />
        </motion.div>
        <motion.span
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-5xl font-bold text-brand-gold drop-shadow-[0_0_22px_rgba(255,215,106,.7)]"
          animate={{ opacity: [0.55, 1, 0.55], scale: [0.94, 1.06, 0.94] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        >
          ?
        </motion.span>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-brand-gold/20 bg-brand-cosmic/70 px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-brand-gold backdrop-blur-md">
          <Sparkles size={9} /> Coming Soon
        </span>
      </div>
      <div className={compact ? "p-3" : "p-4"}>
        <p className={`${compact ? "text-[8px]" : "text-[10px]"} font-bold uppercase tracking-[.18em] text-brand-gold`}>
          Hidden in the stars
        </p>
        <h3 className={`mt-1 font-display font-bold ${compact ? "text-lg" : "text-2xl"}`}>
          Mystery Companion
        </h3>
      </div>
    </motion.article>
  );
}
