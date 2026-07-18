"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { CompanionResult } from "@/components/CompanionResult";
import { SaveCompanionModal } from "@/components/companion/SaveCompanionModal";
import {
  GeneratedCompanion,
  restoreAriaCompanion,
} from "@/lib/pet/generator";
import {
  getPendingCompanion,
  getSavedCompanion,
  hasCompanionEmailBinding,
  markCompanionEmailBinding,
  saveCompanion,
  saveGuestCompanionSnapshot,
} from "@/lib/companion-storage";

type RestoredOwnership = {
  id: string;
  zodiac: string;
  form: string;
  created_at?: string;
};

export default function CompanionPage() {
  const [companion, setCompanion] = useState<GeneratedCompanion | null>(null);
  const [saved, setSaved] = useState(false);
  const [ready, setReady] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadCompanion() {
      const pending = getPendingCompanion();
      const persisted = getSavedCompanion();
      let current = pending || persisted?.companion || null;

      const hash = new URLSearchParams(window.location.hash.slice(1));
      const accessToken = hash.get("access_token");
      if (accessToken) {
        try {
          const response = await fetch("/api/auth/restore-companion", {
            headers: { Authorization: `Bearer ${accessToken}` },
            cache: "no-store",
          });
          const payload = (await response.json()) as {
            companion?: RestoredOwnership;
            email?: string;
          };
          if (response.ok && payload.companion) {
            current = restoreAriaCompanion(payload.companion);
            saveCompanion(current);
            saveGuestCompanionSnapshot(current);
            if (payload.email) markCompanionEmailBinding(current.id, payload.email);
          }
        } catch {
          // Keep the device-local companion if a used or expired link cannot be restored.
        } finally {
          window.history.replaceState({}, "", "/companion");
        }
      }

      if (current) {
        // The guest owns this local snapshot before any account or email step.
        saveGuestCompanionSnapshot(current);
        saveCompanion(current);
      }
      if (!active) return;
      setCompanion(current);
      setSaved(Boolean(current && hasCompanionEmailBinding(current.id)));
      setReady(true);
    }

    void loadCompanion();
    return () => {
      active = false;
    };
  }, []);

  function persistLocally() {
    if (!companion) return;
    saveCompanion(companion);
    saveGuestCompanionSnapshot(companion);
  }

  function openMemory() {
    persistLocally();
  }

  function handleSaved(email: string) {
    if (!companion) return;
    markCompanionEmailBinding(companion.id, email);
    setSaved(true);
  }

  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <Navbar />
      {ready && companion ? (
        <CompanionResult
          companion={companion}
          saved={saved}
          onSave={() => setSaveModalOpen(true)}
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
      {companion ? (
        <SaveCompanionModal
          companion={companion}
          open={saveModalOpen}
          onClose={() => setSaveModalOpen(false)}
          onSaved={handleSaved}
        />
      ) : null}
    </main>
  );
}
