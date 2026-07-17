"use client";

import { motion } from "framer-motion";
import { Bookmark, Camera, Check, Sparkles } from "lucide-react";
import { GeneratedCompanion } from "@/lib/pet/generator";
import { PetShowcase } from "@/components/pet/PetShowcase";
import { MagicButton } from "@/components/MagicButton";

export function CompanionResult({
  companion,
  saved,
  onSave,
  onMemory,
}: {
  companion: GeneratedCompanion;
  saved: boolean;
  onSave: () => void;
  onMemory: () => void;
}) {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-8 sm:px-8">
      <motion.header
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto mb-10 max-w-2xl text-center"
      >
        <div className="magic-pill"><Sparkles size={13} /> The bond is real</div>
        <h1 className="mt-5 font-display text-4xl font-bold sm:text-6xl">
          Your Companion Has Been Born ✨
        </h1>
        <p className="mt-3 text-white/45">
          {companion.zodiac} energy · Birthday number {companion.birthdayNumber}
        </p>
      </motion.header>

      <div className="grid items-center gap-8 lg:grid-cols-[.9fr_1.1fr]">
        <PetShowcase
          petImage={companion.image}
          petName={companion.name}
          rarity={companion.rarity}
          element={companion.species}
          imagePosition={companion.imagePosition}
          imageFilter={companion.imageFilter}
        />
        <motion.section
          initial={{ opacity: 0, x: 25 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-[2.5rem] border border-white/10 bg-white/[.045] p-7 backdrop-blur-xl sm:p-10"
        >
          <p className="text-xs font-bold uppercase tracking-[.22em] text-brand-gold">
            {companion.rarity} companion
          </p>
          <h2 className="mt-3 font-display text-5xl font-bold">{companion.name}</h2>
          <p className="mt-2 text-xl text-violet-200">{companion.species}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {companion.traits.map((trait) => (
              <span key={trait} className="rounded-full border border-brand-gold/15 bg-brand-gold/[.06] px-4 py-2 text-sm text-brand-gold">
                {trait}
              </span>
            ))}
          </div>
          <p className="mt-7 text-lg leading-8 text-white/68">{companion.story}</p>
          <p className="mt-5 leading-7 text-white/42">{companion.description}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <MagicButton onClick={onMemory} className="flex-1">
              <Camera size={18} /> Create Memory With My Companion
            </MagicButton>
            <button
              onClick={onSave}
              className="inline-flex h-[3.65rem] flex-1 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[.05] px-6 font-bold transition hover:bg-white/10"
            >
              {saved ? <Check size={18} className="text-emerald-300" /> : <Bookmark size={18} />}
              {saved ? "Companion Saved" : "Save My Companion"}
            </button>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
