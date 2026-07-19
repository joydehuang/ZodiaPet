"use client";

import { motion } from "framer-motion";
import { ArrowRight, Bookmark, Camera, Check, Heart, Sparkles } from "lucide-react";
import {
  createCompanionStory,
  GeneratedCompanion,
} from "@/lib/pet/generator";
import { CompanionImage } from "@/components/CompanionImage";
import { PetShowcase } from "@/components/pet/PetShowcase";
import { MagicButton } from "@/components/MagicButton";
import { ARIA_FORMS } from "@/data/aria-forms";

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
  const ariaForm = ARIA_FORMS[companion.starForm];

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
        <p className="mt-4 text-white/50">
          Your companion was created from your unique cosmic signature.
        </p>
      </motion.header>

      <div className="grid items-center gap-8 lg:grid-cols-[.9fr_1.1fr]">
        <PetShowcase
          petImage={companion.image}
          petName={companion.name}
          rarity={companion.rarity}
          element={companion.species}
          starForm={companion.starForm}
          imagePosition={companion.imagePosition}
          imageFilter={companion.imageFilter}
          showRarity={false}
        />
        <motion.section
          initial={{ opacity: 0, x: 25 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-[2.5rem] border border-white/10 bg-white/[.045] p-7 backdrop-blur-xl sm:p-10"
        >
          <p className="text-xs font-bold uppercase tracking-[.22em] text-brand-gold">
            Your companion
          </p>
          <h2 className="mt-3 font-display text-5xl font-bold">{companion.name}</h2>
          <p className="mt-2 text-xl text-violet-200">{companion.species}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/[.08] bg-white/[.035] p-4">
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/35">
                Cosmic Affinity
              </p>
              <p className="mt-2 font-display text-lg font-bold">
                {companion.zodiac} {ariaForm.symbol}
              </p>
            </div>
            <div className="rounded-2xl border border-brand-gold/15 bg-brand-gold/[.055] p-4">
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-brand-gold/65">
                Star Form
              </p>
              <p className="mt-2 font-display text-lg font-bold text-brand-gold">
                {ariaForm.symbol} {ariaForm.formName}
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-white/48">
            {ariaForm.description}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {companion.traits.map((trait) => (
              <span
                key={trait}
                className="rounded-full border border-brand-gold/15 bg-brand-gold/[.06] px-4 py-2 text-sm text-brand-gold"
              >
                {trait}
              </span>
            ))}
          </div>

          <div className="mt-8 border-t border-white/[.08] pt-7">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">
              Why {companion.name} chose you
            </p>
            <p className="mt-4 text-lg leading-8 text-white/68">
              {createCompanionStory(companion)}
            </p>
          </div>
        </motion.section>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="mt-8 grid items-center gap-6 rounded-[2rem] border border-brand-gold/15 bg-brand-gold/[.045] p-6 backdrop-blur-xl sm:p-8 md:grid-cols-[1fr_auto]"
      >
        <div>
          <p className="flex items-center gap-2 text-sm font-bold text-brand-gold">
            <Heart size={16} /> Your journey starts here
          </p>
          <p className="mt-2 text-white/48">Bring your companion into your real world.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <MagicButton href="/memory/create" beforeNavigate={onMemory}>
            <Camera size={18} /> Create My First Memory ✨
          </MagicButton>
          <button
            onClick={onSave}
            className="inline-flex h-[3.65rem] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[.05] px-6 font-bold transition hover:bg-white/10"
          >
            {saved ? <Check size={18} className="text-emerald-300" /> : <Bookmark size={18} />}
            {saved ? "Companion Saved" : "Save My Companion ✨"}
          </button>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        className="memory-panel relative mt-16 grid items-center gap-10 overflow-hidden px-7 py-10 sm:px-10 sm:py-12 lg:grid-cols-[1fr_.8fr] lg:px-14"
      >
        <div className="relative z-10">
          <div className="magic-pill"><Camera size={14} /> AI Memory</div>
          <h2 className="mt-6 font-display text-4xl font-bold sm:text-5xl">
            Create Magical <span className="magic-text">Memories</span>
          </h2>
          <p className="mt-5 max-w-xl leading-7 text-white/52">
            Turn your favorite moments into fantasy adventures with your companion.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <MagicButton href="/memory/create" beforeNavigate={onMemory}>
              Create Memory <ArrowRight size={17} />
            </MagicButton>
            <span className="rounded-full border border-brand-gold/20 bg-brand-gold/[.08] px-4 py-2 text-sm font-bold text-brand-gold">
              $4.99
            </span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm">
          <div className="absolute inset-8 rounded-full bg-brand-purple/40 blur-[65px]" />
          <CompanionImage
            companion={companion}
            className="relative aspect-square rounded-[2.25rem] border border-brand-gold/20 shadow-[0_30px_90px_rgba(0,0,0,.45)]"
          />
          <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/10 bg-brand-cosmic/80 px-4 py-3 text-center text-sm font-semibold backdrop-blur-lg">
            You + {companion.name} · Your first magical memory
          </div>
        </div>
      </motion.section>
    </div>
  );
}
