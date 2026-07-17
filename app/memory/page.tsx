"use client";

import { useEffect, useState } from "react";
import { Camera, ImagePlus, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { CompanionImage } from "@/components/CompanionImage";
import { MagicButton } from "@/components/MagicButton";
import { SavedCompanion, getSavedCompanion } from "@/lib/companion-storage";

export default function MemoryPage() {
  const [saved, setSaved] = useState<SavedCompanion | null>(null);
  const [notice, setNotice] = useState(false);

  useEffect(() => setSaved(getSavedCompanion()), []);

  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <Navbar />
      <section className="mx-auto grid min-h-[720px] max-w-6xl items-center gap-12 px-5 pb-24 pt-10 sm:px-8 lg:grid-cols-[1fr_.9fr]">
        <div>
          <div className="magic-pill"><Camera size={14} /> AI Memory preview</div>
          <h1 className="mt-6 font-display text-5xl font-bold leading-tight sm:text-6xl">
            Create Magical <span className="magic-text">Memories</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-white/52">
            Turn your moments into fantasy adventures with your companion.
          </p>
          {saved ? (
            <p className="mt-5 text-sm text-brand-gold">
              {saved.companion.name} will remain the same companion in every future memory.
            </p>
          ) : (
            <p className="mt-5 text-sm text-white/35">Discover and save a companion first.</p>
          )}
          <MagicButton
            onClick={() => setNotice(true)}
            disabled={!saved}
            className="mt-8 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ImagePlus size={18} /> Create Memory
          </MagicButton>
          {notice && (
            <p className="mt-4 max-w-md rounded-2xl border border-brand-gold/15 bg-brand-gold/[.06] p-4 text-sm leading-6 text-white/55">
              The memory studio structure is ready. Photo generation and payment stay outside this focused MVP flow.
            </p>
          )}
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute inset-8 rounded-full bg-brand-purple/35 blur-[70px]" />
          {saved ? (
            <CompanionImage
              companion={saved.companion}
              className="relative aspect-square rounded-[2.5rem] border border-brand-gold/20 shadow-[0_35px_100px_rgba(0,0,0,.4)]"
            />
          ) : (
            <div className="relative grid aspect-square place-items-center rounded-[2.5rem] border border-dashed border-white/15 bg-white/[.035]">
              <Sparkles className="text-white/20" size={50} />
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
