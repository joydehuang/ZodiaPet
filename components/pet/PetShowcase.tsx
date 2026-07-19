"use client";

import { motion } from "framer-motion";
import { Gem, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { ARIA_FORMS, AriaElement } from "@/data/aria-forms";

export type PetShowcaseProps = {
  petImage: string;
  petName: string;
  rarity: string;
  element: string;
  starForm?: AriaElement;
  className?: string;
  imagePosition?: string;
  imageFilter?: string;
  showRarity?: boolean;
};

const particles = Array.from({ length: 16 }, (_, index) => ({
  id: index,
  left: (index * 37 + 11) % 94,
  top: (index * 53 + 7) % 88,
  size: 2 + (index % 3),
  delay: (index % 7) * 0.42,
  duration: 4.5 + (index % 5) * 0.7,
}));

export function PetShowcase({
  petImage,
  petName,
  rarity,
  element,
  starForm,
  className,
  imagePosition = "0% 50%",
  imageFilter,
  showRarity = true,
}: PetShowcaseProps) {
  const special = rarity === "Legendary" || rarity === "Celestial";
  const atlas = petImage.includes("cosmic-pets-atlas");
  const theme = starForm ? ARIA_FORMS[starForm] : undefined;

  return (
    <motion.article
      initial={{ opacity: 0, scale: 0.92, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "relative isolate overflow-hidden rounded-[2.7rem] border border-white/15 bg-white/[.055] p-3 shadow-[0_35px_110px_rgba(11,16,38,.65)] backdrop-blur-2xl",
        special &&
          "border-[#FFD76A]/30 shadow-[0_35px_120px_rgba(108,74,182,.46)]",
        className,
      )}
    >
      <motion.div
        aria-hidden
        className="absolute left-1/2 top-[38%] -z-10 h-[74%] w-[74%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
        style={{
          background:
            (theme
              ? `radial-gradient(circle, ${theme.particleGlow}, rgba(108,74,182,.2) 46%, transparent 72%)`
              : undefined) ||
            "radial-gradient(circle, rgba(139,92,246,.58), rgba(59,130,246,.2) 42%, transparent 72%)",
        }}
        animate={{
          rotate: 360,
          opacity: [0.48, 0.9, 0.48],
          scale: [0.92, 1.08, 0.92],
        }}
        transition={{
          rotate: { duration: 18, repeat: Infinity, ease: "linear" },
          opacity: { duration: 4, repeat: Infinity, ease: "easeInOut" },
          scale: { duration: 5, repeat: Infinity, ease: "easeInOut" },
        }}
      />

      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {particles.map((particle) => (
          <motion.i
            key={particle.id}
            className="absolute rounded-full"
            style={{
              left: `${particle.left}%`,
              top: `${particle.top}%`,
              width: particle.size,
              height: particle.size,
              backgroundColor: theme?.particle || "#ede9fe",
              boxShadow: `0 0 12px ${theme?.particleGlow || "#c4b5fd"}`,
            }}
            animate={{
              y: [12, -42],
              opacity: [0, 0.9, 0],
              scale: [0.6, 1.25, 0.7],
            }}
            transition={{
              duration: particle.duration,
              delay: particle.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      {special && (
        <motion.div
          aria-hidden
          className="absolute inset-5 -z-10 rounded-[2.2rem] border border-[#FFD76A]/20"
          animate={{
            boxShadow: [
              "0 0 25px rgba(108,74,182,.18)",
              `0 0 68px ${theme?.particleGlow || "rgba(255,215,106,.34)"}`,
              "0 0 25px rgba(108,74,182,.18)",
            ],
          }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        />
      )}

      <div
        className="relative min-h-[440px] overflow-hidden rounded-[2.2rem] sm:min-h-[510px]"
        style={{
          background: "linear-gradient(to bottom, #18143f, #0B1026)",
        }}
      >
        {theme && (
          <img
            src={theme.backgroundImage}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        {theme && (
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1026]/70 via-transparent to-[#0B1026]/10" />
        )}
        {starForm && (
          <span
            className="absolute left-5 top-5 z-30 rounded-full border border-white/15 bg-[#0B1026]/65 px-3 py-2 text-[10px] font-bold uppercase tracking-[.16em] backdrop-blur-lg"
            style={{ color: theme?.accent }}
          >
            Star Form: {theme?.formName}
          </span>
        )}
        <motion.div
          className="absolute inset-0 z-10"
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        >
          {atlas ? (
            <div
              role="img"
              aria-label={`${petName}, a magical ${element} companion`}
              className="absolute inset-0 bg-no-repeat"
              style={{
                backgroundImage: `url(${petImage})`,
                backgroundSize: "400% 300%",
                backgroundPosition: imagePosition,
                filter: imageFilter,
              }}
            />
          ) : (
            <img
              src={petImage}
              alt={`${petName}, a magical ${element} companion`}
              style={{ filter: imageFilter }}
              className="h-full w-full object-cover object-center drop-shadow-[0_22px_25px_rgba(8,8,35,.55)]"
            />
          )}
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e2b] via-transparent to-transparent" />
      </div>

      <div className="relative z-30 mx-2 -mt-1 flex items-center justify-between rounded-[1.6rem] border border-[#FFD76A]/10 bg-[#0B1026]/90 p-5 backdrop-blur-xl">
        <div>
          <p
            className="text-[10px] font-bold uppercase tracking-[.22em] text-[#FFD76A]"
            style={theme ? { color: theme.accent } : undefined}
          >
            {starForm ? `Star Form: ${theme?.formName}` : `${element} companion`}
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold">{petName}</h2>
        </div>
        {showRarity && (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[.07] px-3 py-2 text-xs font-bold",
              special &&
                "border-[#FFD76A]/30 bg-[#FFD76A]/10 text-[#FFE9A8]",
            )}
          >
            <Gem size={13} /> {rarity}
          </span>
        )}
      </div>

      <motion.span
        aria-hidden
        className="absolute right-7 top-7 z-30 text-violet-100"
        animate={{ rotate: [0, 15, 0], scale: [1, 1.3, 1], opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 2.6, repeat: Infinity }}
      >
        <Sparkles size={24} />
      </motion.span>
    </motion.article>
  );
}
