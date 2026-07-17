"use client";

import { motion } from "framer-motion";
import { CompanionTemplate } from "@/data/companions";
import { CompanionImage } from "@/components/CompanionImage";

export function PetCard({
  companion,
  index = 0,
}: {
  companion: CompanionTemplate;
  index?: number;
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
        className="aspect-square rounded-[1.55rem] transition duration-500 group-hover:scale-[1.02]"
      />
      <div className="p-4">
        <p className="text-[10px] font-bold uppercase tracking-[.18em] text-brand-gold">
          {companion.species}
        </p>
        <h3 className="mt-1 font-display text-2xl font-bold">{companion.name}</h3>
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
      </div>
    </motion.article>
  );
}
