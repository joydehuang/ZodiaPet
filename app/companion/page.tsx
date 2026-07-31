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
  saveCompanion,
  saveCompanionEmailInterest,
  saveGuestCompanionSnapshot,
  setMvpUserId,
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
      let isSaved = Boolean(
        current && persisted?.companion.id === current.id,
      );

      const hash = new URLSearchParams(window.location.hash.slice(1));
      const accessToken = hash.get("access_token");
      if (accessToken) {
        let restored = false;
        try {
          const response = await fetch("/api/auth/restore-companion", {
            headers: { Authorization: `Bearer ${accessToken}` },
            cache: "no-store",
          });
          const payload = (await response.json()) as {
            companion?: RestoredOwnership;
            email?: string;
            userId?: string;
          };
          if (response.ok && payload.companion) {
            current = restoreAriaCompanion(payload.companion);
            if (payload.userId) setMvpUserId(payload.userId);
            saveCompanion(current);
            saveGuestCompanionSnapshot(current);
            isSaved = true;
            restored = true;
          }
        } catch {
          // Keep the device-local companion if a used or expired link cannot be restored.
        } finally {
          if (!restored) window.history.replaceState({}, "", "/companion");
        }
        if (restored) {
          window.location.replace("/profile");
          return;
        }
      }

      if (current) {
        // Keep a lightweight draft so the reveal survives a refresh. The full
        // companion is only persisted when the user explicitly saves it.
        saveGuestCompanionSnapshot(current);
      }
      if (!active) return;
      setCompanion(current);
      setSaved(isSaved);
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
    setSaved(true);
  }

  function openMemory() {
    persistLocally();
  }

  function handleSave() {
    persistLocally();
    setSaveModalOpen(true);
  }

  async function handleEmailCaptured(email: string) {
    if (!companion) throw new Error("Your companion could not be found.");
    saveCompanionEmailInterest(companion.id, email);
    const response = await fetch("/api/auth/magic-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        companion: {
          id: companion.id,
          name: companion.name,
          form: companion.formName,
          zodiac: companion.zodiac,
          reference_image: "/pets/aria/aria-transparent.png",
        },
      }),
    });
    const result = (await response.json()) as {
      error?: string;
      emailSent?: boolean;
    };
    if (!response.ok) {
      throw new Error(
        result.error || "The magic link could not be sent. Please try again.",
      );
    }
    return { emailSent: Boolean(result.emailSent) };
  }

  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <Navbar />
      {ready && companion ? (
        <CompanionResult
          companion={companion}
          saved={saved}
          onSave={handleSave}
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
          companionName={companion.name}
          open={saveModalOpen}
          onClose={() => setSaveModalOpen(false)}
          onEmailCaptured={handleEmailCaptured}
        />
      ) : null}
    </main>
  );
}
