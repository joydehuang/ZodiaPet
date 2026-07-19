"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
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
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
      onClick={() => onSelect(scene)}
      aria-pressed={selected}
      className={`group overflow-hidden rounded-[1.7rem] border p-2 text-left transition ${
        selected
          ? "border-brand-gold/60 bg-brand-gold/[.08] shadow-[0_0_35px_rgba(255,215,106,.12)]"
          : "border-white/10 bg-white/[.035] hover:-translate-y-1 hover:border-white/20"
      }`}
    >
      <div
        className={`relative grid aspect-[16/10] place-items-center overflow-hidden rounded-[1.2rem] bg-gradient-to-br ${item.previewClass}`}
      >
        <div className="absolute inset-0 opacity-50 [background-image:radial-gradient(circle_at_20%_30%,white_0_1px,transparent_1.5px),radial-gradient(circle_at_72%_58%,#FFD76A_0_1px,transparent_1.5px)] [background-size:43px_43px,61px_61px]" />
        <span className="relative text-4xl text-brand-gold drop-shadow-[0_0_18px_rgba(255,215,106,.6)]">
          {item.emoji}
        </span>
        {selected && (
          <span className="absolute right-3 top-3 grid size-7 place-items-center rounded-full bg-brand-gold text-brand-cosmic">
            <Check size={15} strokeWidth={3} />
          </span>
        )}
      </div>
      <div className="px-3 pb-3 pt-4">
        <h3 className="font-display text-lg font-bold">{item.name}</h3>
        <p className="mt-2 text-sm leading-6 text-white/42">{item.description}</p>
      </div>
    </motion.button>
  );
}
