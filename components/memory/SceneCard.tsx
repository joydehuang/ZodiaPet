"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Check, Compass } from "lucide-react";
import { SCENES, SceneType } from "@/lib/memory";

export function SceneCard({
  scene,
  selected,
  index,
  onSelect,
}: {
  scene: SceneType;
  selected: boolean;
  index: number;
  onSelect: (scene: SceneType) => void;
}) {
  const item = SCENES[scene];

  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.45 }}
      whileHover={{ y: -5 }}
      onClick={() => onSelect(scene)}
      aria-pressed={selected}
      className={`group relative overflow-hidden rounded-[2rem] border p-2 text-left transition duration-300 ${
        selected
          ? "border-brand-gold/70 bg-brand-gold/[.09] shadow-[0_0_0_1px_rgba(255,215,106,.15),0_22px_70px_rgba(0,0,0,.38),0_0_45px_rgba(255,215,106,.13)]"
          : "border-white/10 bg-white/[.035] shadow-[0_18px_55px_rgba(0,0,0,.22)] hover:border-white/25"
      }`}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[1.45rem] bg-brand-cosmic">
        <Image
          src={item.previewImage}
          alt={`${item.name} magical memory scene`}
          fill
          sizes="(min-width: 1024px) 460px, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition duration-700 group-hover:scale-[1.035]"
          style={{ objectPosition: item.previewPosition }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080d25]/95 via-transparent to-black/10" />
        <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#080d25]/65 px-3 py-2 text-[10px] font-bold uppercase tracking-[.16em] text-white/80 backdrop-blur-md">
          <Compass size={13} className="text-brand-gold" /> Memory Scene
        </span>
        {selected ? (
          <span className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-brand-gold text-brand-cosmic shadow-[0_0_25px_rgba(255,215,106,.45)]">
            <Check size={18} strokeWidth={3} />
          </span>
        ) : null}
        <div className="absolute inset-x-5 bottom-4">
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-brand-gold/85">
            {item.eyebrow}
          </p>
          <h3 className="mt-1 font-display text-2xl font-bold text-white">
            {item.name}
          </h3>
        </div>
      </div>
      <p className="px-4 pb-4 pt-4 text-sm leading-6 text-white/52">
        {item.description}
      </p>
    </motion.button>
  );
}
