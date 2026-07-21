"use client";

import { motion } from "framer-motion";
import { CheckCircle2, LockKeyhole, Sparkles } from "lucide-react";
import type { CompanionUniverseEntry } from "@/data/companion-universe";
import { CompanionImage } from "@/components/CompanionImage";

const mysteryStars = [
  { left: "18%", top: "22%", delay: 0 },
  { left: "76%", top: "18%", delay: 0.7 },
  { left: "84%", top: "67%", delay: 1.1 },
  { left: "24%", top: "76%", delay: 1.6 },
  { left: "52%", top: "10%", delay: 2.1 },
  { left: "40%", top: "31%", delay: 0.4 },
  { left: "67%", top: "81%", delay: 1.9 },
  { left: "10%", top: "52%", delay: 2.4 },
  { left: "91%", top: "38%", delay: 1.3 },
];

export function PetCard({
  companion,
  index = 0,
  compact = false,
}: {
  companion: CompanionUniverseEntry;
  index?: number;
  compact?: boolean;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.06 }}
      className={`group overflow-hidden rounded-[2rem] border bg-white/[.045] p-2 backdrop-blur-xl ${
        companion.status === "owned"
          ? "border-brand-gold/35 shadow-[0_0_45px_rgba(255,215,106,.1)]"
          : "border-white/10"
      }`}
    >
      <div className="relative overflow-hidden rounded-[1.55rem]">
        <CompanionImage
          companion={companion}
          className={`${compact ? "aspect-[4/5]" : "aspect-square"} rounded-[1.55rem] transition duration-500 group-hover:scale-[1.02] ${
            companion.status === "future" ? "brightness-[.72] saturate-[.8]" : ""
          }`}
        />
        {companion.status === "future" ? (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-cosmic/45 via-transparent to-brand-purple/10" />
        ) : null}
        <span
          className={`absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[8px] font-bold uppercase tracking-[.1em] backdrop-blur-md ${
            companion.status === "owned"
              ? "border-brand-gold/30 bg-brand-cosmic/75 text-brand-gold"
              : "border-white/10 bg-brand-cosmic/70 text-white/60"
          }`}
        >
          {companion.status === "owned" ? (
            <CheckCircle2 size={9} />
          ) : (
            <LockKeyhole size={9} />
          )}
          {companion.status === "owned" ? "Your Companion" : "Coming Soon"}
        </span>
      </div>
      <div className={compact ? "p-3" : "p-4"}>
        <p className={`${compact ? "text-[8px]" : "text-[10px]"} font-bold uppercase tracking-[.18em] text-brand-gold`}>
          {companion.species}
        </p>
        <h3 className={`mt-1 font-display font-bold ${compact ? "text-lg" : "text-2xl"}`}>
          {companion.name}
        </h3>
        <p className={`mt-2 ${compact ? "text-[9px]" : "text-xs"} font-semibold uppercase tracking-[.12em] ${
          companion.status === "owned" ? "text-brand-gold/80" : "text-white/35"
        }`}>
          {companion.status === "owned" ? "✓ Your Companion" : "Future Companion"}
        </p>
        {companion.status === "future" ? (
          <p className="mt-1 text-[9px] leading-4 text-white/25">More companions are coming</p>
        ) : null}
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
  companion,
  index = 5,
  compact = false,
}: {
  companion: { name: string; image: null; status: "secret" };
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
        <div className="absolute left-1/2 top-[48%] size-[72%] -translate-x-1/2 -translate-y-1/2">
          <motion.div
            className="relative size-full rounded-full border border-violet-300/10 shadow-[0_0_55px_rgba(108,74,182,.5)]"
            animate={{ rotate: 360 }}
            transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
          >
            <div className="absolute inset-[12%] rounded-full border border-dashed border-brand-gold/20" />
          </motion.div>
        </div>
        <div className="absolute left-1/2 top-[48%] size-[62%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/20 blur-2xl" />
        <div className="absolute left-1/2 top-[55%] h-[78%] w-[94%] -translate-x-1/2 -translate-y-1/2">
          <motion.div
            aria-hidden="true"
            className="size-full drop-shadow-[0_0_24px_rgba(139,92,246,.72)]"
            animate={{ y: [0, -5, 0], scale: [0.98, 1.02, 0.98] }}
            transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <svg
              viewBox="0 0 260 300"
              className="h-full w-full overflow-visible"
              role="img"
              aria-label="Silhouette of a cracked mystery egg"
            >
              <defs>
                <linearGradient id="mysteryEggShadow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#251859" />
                  <stop offset="0.5" stopColor="#110c30" />
                  <stop offset="1" stopColor="#060817" />
                </linearGradient>
                <radialGradient id="mysteryEggOpening" cx="50%" cy="50%" r="50%">
                  <stop offset="0" stopColor="#8b5cf6" stopOpacity=".48" />
                  <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
                </radialGradient>
                <filter id="mysteryQuestionGlow" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <ellipse cx="130" cy="156" rx="80" ry="55" fill="url(#mysteryEggOpening)" />

              {/* The lifted upper shell leaves a jagged, glowing opening. */}
              <path
                d="M79 122C69 89 81 55 106 36C121 25 140 25 155 36C179 55 191 89 181 122L164 137L147 119L128 139L109 120L94 137Z"
                fill="url(#mysteryEggShadow)"
                stroke="#a78bfa"
                strokeOpacity=".48"
                transform="translate(5 -8) rotate(4 130 132)"
              />
              <path d="M93 70C107 49 126 39 143 42" fill="none" stroke="#c4b5fd" strokeOpacity=".12" strokeWidth="3" strokeLinecap="round" />

              {/* A deep lower shell hides the companion that is still forming. */}
              <path
                d="M70 157L93 172L109 153L128 174L147 152L164 171L190 155C199 177 202 202 196 225C188 255 162 274 130 274C98 274 72 255 64 225C58 202 62 179 70 157Z"
                fill="url(#mysteryEggShadow)"
                stroke="#a78bfa"
                strokeOpacity=".55"
              />
              <path
                d="M82 205C92 244 111 258 131 261"
                fill="none"
                stroke="#c4b5fd"
                strokeOpacity=".11"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Floating shell fragments make the hatching moment unmistakable. */}
              <path d="M58 146L68 136L75 149L65 155Z" fill="#15103a" stroke="#a78bfa" strokeOpacity=".4" />
              <path d="M194 139L205 148L195 158L188 147Z" fill="#15103a" stroke="#a78bfa" strokeOpacity=".4" />

              <text
                x="130"
                y="218"
                textAnchor="middle"
                fontFamily="Arial, sans-serif"
                fontSize="76"
                fontWeight="800"
                fill="#FFD76A"
                fillOpacity=".92"
                filter="url(#mysteryQuestionGlow)"
              >
                ?
              </text>
            </svg>
          </motion.div>
        </div>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-brand-gold/20 bg-brand-cosmic/70 px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-brand-gold backdrop-blur-md">
          <Sparkles size={9} /> Coming Soon
        </span>
      </div>
      <div className={compact ? "p-3" : "p-4"}>
        <p className={`${compact ? "text-[8px]" : "text-[10px]"} font-bold uppercase tracking-[.18em] text-brand-gold`}>
          Secret Companion
        </p>
        <h3 className={`mt-1 font-display font-bold ${compact ? "text-lg" : "text-2xl"}`}>
          Waiting Beyond The Stars
        </h3>
        <p className="mt-2 text-[9px] font-bold uppercase tracking-[.16em] text-white/30">
          {companion.name} · Coming Soon
        </p>
      </div>
    </motion.article>
  );
}
