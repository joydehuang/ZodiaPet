"use client";

import { Download, Sparkles } from "lucide-react";
import { SCENES, SceneType } from "@/lib/memory";

export function MemoryPreview({
  imageUrl,
  downloadUrl,
  companionName,
  scene,
  formName,
  formSymbol,
  zodiac,
}: {
  imageUrl: string;
  downloadUrl: string;
  companionName: string;
  scene: SceneType;
  formName?: string;
  formSymbol?: string;
  zodiac?: string;
}) {
  const sceneName = SCENES[scene]?.name || "Magical Adventure";

  return (
    <div className="mx-auto max-w-4xl">
      <header className="text-center">
        <div className="magic-pill"><Sparkles size={13} /> A memory awakened</div>
        <h1 className="mt-5 font-display text-4xl font-bold sm:text-6xl">
          Your First Adventure Is Ready ✨
        </h1>
        <p className="mt-4 text-white/45">
          You and {companionName} · {sceneName}
        </p>
        {formName && (
          <p className="mt-3 text-xs font-bold uppercase tracking-[.16em] text-brand-gold/70">
            {zodiac ? `${zodiac} · ` : ""}Star Form: {formSymbol} {formName}
          </p>
        )}
      </header>

      <section className="reveal-card relative mx-auto mt-10 overflow-hidden p-3 sm:p-4">
        <img
          src={imageUrl}
          alt={`Magical memory with ${companionName}`}
          className="mx-auto aspect-square w-full rounded-[1.6rem] object-cover"
        />
        <div className="pointer-events-none absolute inset-x-4 bottom-4 h-32 rounded-b-[1.6rem] bg-gradient-to-t from-brand-cosmic/80 to-transparent" />
        <span className="absolute bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/15 bg-brand-cosmic/70 px-4 py-2 text-xs font-semibold backdrop-blur-lg">
          Preview · You + {companionName}
        </span>
      </section>

      <section className="memory-panel mx-auto mt-8 max-w-2xl p-7 text-center sm:p-9">
        <Download className="mx-auto text-brand-gold" size={26} />
        <h2 className="mt-4 font-display text-3xl font-bold">
          Keep Your Magical Memory
        </h2>
        <p className="mx-auto mt-3 max-w-lg leading-7 text-white/48">
          Download the original 2K image in full quality.
        </p>
        <a href={downloadUrl} className="magic-button mt-7">
          <Download size={17} /> Download HD Original
        </a>
        <p className="mt-3 text-xs text-white/30">Free during the MVP preview</p>
      </section>
    </div>
  );
}
