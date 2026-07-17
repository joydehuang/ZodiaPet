"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BirthAnimation } from "@/components/BirthAnimation";
import { Logo } from "@/components/logo";
import {
  BirthDateInput,
  generateCompanion,
  GeneratedCompanion,
} from "@/lib/pet/generator";
import { setPendingCompanion } from "@/lib/companion-storage";

export default function BirthPage() {
  const router = useRouter();
  const [companion, setCompanion] = useState<GeneratedCompanion | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("zodiapet-mvp-birth-date");
      if (!raw) {
        router.replace("/discover");
        return;
      }
      setCompanion(generateCompanion(JSON.parse(raw) as BirthDateInput));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The stars went quiet.");
    }
  }, [router]);

  const complete = useCallback(() => {
    if (!companion) return;
    setPendingCompanion(companion);
    router.push("/companion");
  }, [companion, router]);

  if (error) {
    return (
      <main className="fantasy-world grid min-h-screen place-items-center px-5 text-center">
        <div>
          <p className="font-display text-2xl font-bold">{error}</p>
          <a href="/discover" className="mt-5 inline-block text-brand-gold">Try the ritual again →</a>
        </div>
      </main>
    );
  }

  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <nav className="mx-auto max-w-7xl px-5 py-5 sm:px-8"><Logo /></nav>
      {companion ? (
        <BirthAnimation onComplete={complete} />
      ) : (
        <div className="grid min-h-[620px] place-items-center text-white/45">Opening the star gate...</div>
      )}
    </main>
  );
}
