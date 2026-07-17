"use client";

import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { PetShowcase } from "@/components/pet/PetShowcase";
import { MagicButton } from "@/components/MagicButton";
import { BRAND } from "@/lib/brand";

export function Hero() {
  return (
    <section className="relative mx-auto grid min-h-[720px] max-w-7xl items-center gap-14 px-5 pb-24 pt-12 sm:px-8 lg:grid-cols-[1.02fr_.98fr] lg:pt-4">
      <div className="absolute -left-56 top-0 size-[600px] rounded-full bg-brand-purple/15 blur-[100px]" />
      <motion.div
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.75 }}
        className="relative z-10 text-center lg:text-left"
      >
        <div className="magic-pill mb-7">
          <Sparkles size={14} /> An AI fantasy companion experience
        </div>
        <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-[-.055em] sm:text-6xl lg:text-[76px]">
          Meet Your <span className="magic-text">Magical Companion</span> ✨
        </h1>
        <p className="mx-auto mt-7 max-w-xl text-lg leading-8 text-indigo-100/60 lg:mx-0 lg:text-xl">
          Your birthday, personality and cosmic energy create a one-of-a-kind AI pet.
        </p>
        <MagicButton href="/discover" className="mt-9">
          Discover My Companion
          <ArrowRight size={18} className="transition group-hover:translate-x-1" />
        </MagicButton>
        <p className="mt-5 text-xs text-white/32">Free to discover · No sign-up</p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 0.12 }}
        className="relative z-10 mx-auto w-full max-w-[520px]"
      >
        <PetShowcase
          petImage="/pets/aria/aria-transparent.png"
          petName={BRAND.mascot.name}
          rarity="Legendary"
          element={BRAND.mascot.species}
        />
      </motion.div>
    </section>
  );
}
