"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Camera, Eye, Sparkles } from "lucide-react";
import { PetShowcase } from "@/components/pet/PetShowcase";
import { MagicButton } from "@/components/MagicButton";
import { ARIA_MEMORY_FUNNEL } from "@/components/home/offer";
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
          <Camera size={14} /> AI memory photo
        </div>
        <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-[-.055em] sm:text-6xl lg:text-[72px]">
          An AI memory photo with <span className="magic-text">Aria</span>
        </h1>
        <p className="mx-auto mt-7 max-w-xl text-lg leading-8 text-indigo-100/70 lg:mx-0 lg:text-xl">
          Aria, your star dragon companion, joins your photo. See a preview,
          then pay {ARIA_MEMORY_FUNNEL.priceLabel} once to unlock the HD image.
          No subscription.
        </p>
        <MagicButton href={ARIA_MEMORY_FUNNEL.startHref} className="mt-9">
          {ARIA_MEMORY_FUNNEL.cta}
          <ArrowRight size={18} className="transition group-hover:translate-x-1" />
        </MagicButton>
        <p className="mt-4 text-sm leading-6 text-white/50">
          Next: your birthday, so Aria&apos;s star form can meet you.
        </p>
        <Link
          href={ARIA_MEMORY_FUNNEL.studioHref}
          className="mt-3 inline-block text-sm text-white/45 underline-offset-4 transition hover:text-brand-gold hover:underline"
        >
          Already saved Aria? Open the memory studio
        </Link>
        <div
          className="mx-auto mt-7 flex w-full max-w-[280px] flex-col items-center gap-2 rounded-2xl border border-white/[.08] bg-white/[.035] px-4 py-3 text-left backdrop-blur-md sm:w-fit sm:max-w-none sm:flex-row sm:gap-3 lg:mx-0"
          aria-label="Create a memory, see a preview, then pay once for the HD image"
        >
          <JourneyStep icon={<Camera size={15} />} label="Create" />
          <ArrowRight className="shrink-0 rotate-90 text-brand-gold/45 sm:rotate-0" size={14} />
          <JourneyStep icon={<Eye size={15} />} label="Preview" />
          <ArrowRight className="shrink-0 rotate-90 text-brand-gold/45 sm:rotate-0" size={14} />
          <JourneyStep icon={<Sparkles size={15} />} label="Pay once for HD" />
        </div>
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
          element="Star dragon"
        />
      </motion.div>
    </section>
  );
}

function JourneyStep({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-white/55 sm:text-xs">
      <span className="text-brand-gold">{icon}</span>
      <span className="whitespace-nowrap">{label}</span>
    </div>
  );
}
