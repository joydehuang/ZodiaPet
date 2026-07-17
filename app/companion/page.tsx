"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { CompanionResult } from "@/components/CompanionResult";
import { GeneratedCompanion } from "@/lib/pet/generator";
import {
  getPendingCompanion,
  getSavedCompanion,
  saveCompanion,
} from "@/lib/companion-storage";

export default function CompanionPage() {
  const router = useRouter();
  const [companion, setCompanion] = useState<GeneratedCompanion | null>(null);
  const [saved, setSaved] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const pending = getPendingCompanion();
    const persisted = getSavedCompanion();
    setCompanion(pending || persisted?.companion || null);
    setSaved(Boolean(persisted && (!pending || persisted.companion.id === pending.id)));
    setReady(true);
  }, []);

  function persist() {
    if (!companion) return;
    saveCompanion(companion);
    setSaved(true);
  }

  function openMemory() {
    persist();
    router.push("/memory");
  }

  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <Navbar />
      {ready && companion ? (
        <CompanionResult
          companion={companion}
          saved={saved}
          onSave={persist}
          onMemory={openMemory}
        />
      ) : ready ? (
        <div className="grid min-h-[650px] place-items-center px-5 text-center">
          <div>
            <Sparkles className="mx-auto text-brand-gold" />
            <h1 className="mt-5 font-display text-3xl font-bold">Your companion is still waiting.</h1>
            <a href="/discover" className="magic-button mt-7">Begin the discovery</a>
          </div>
        </div>
      ) : null}
    </main>
  );
}
