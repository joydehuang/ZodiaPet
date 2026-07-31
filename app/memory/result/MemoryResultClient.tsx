"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { MagicButton } from "@/components/MagicButton";
import { MemoryPreview } from "@/components/memory/MemoryPreview";
import { ARIA_ELEMENTS, ARIA_FORMS, AriaElement } from "@/data/aria-forms";
import { PublicAiMemory } from "@/lib/memories/types";

export default function MemoryResultClient() {
  const router = useRouter();
  const query = useSearchParams();
  const [memory, setMemory] = useState<PublicAiMemory | null>(null);
  const [error, setError] = useState("");
  const snapshot = memory?.pet_snapshot as
    | { metadata?: Record<string, unknown> }
    | undefined;
  const storedElement = snapshot?.metadata?.star_form;
  const element =
    typeof storedElement === "string" &&
    ARIA_ELEMENTS.includes(storedElement as AriaElement)
      ? (storedElement as AriaElement)
      : undefined;
  const ariaForm = element ? ARIA_FORMS[element] : undefined;
  const zodiac =
    typeof snapshot?.metadata?.zodiac === "string"
      ? snapshot.metadata.zodiac
      : undefined;

  useEffect(() => {
    let active = true;
    const memoryId =
      query.get("id") || sessionStorage.getItem("zodiapet-current-memory-id");
    if (!memoryId) {
      router.replace("/memory/create");
      return () => {
        active = false;
      };
    }
    const resolvedMemoryId = memoryId;

    async function load() {
      try {
        const response = await fetch(
          `/api/memories?id=${encodeURIComponent(resolvedMemoryId)}`,
          { cache: "no-store" },
        );
        const value = await response.json();
        if (!response.ok) throw new Error(value.error || "Memory not found.");
        const next = value as PublicAiMemory;
        if (next.status === "created" || next.status === "generating") {
          router.replace(`/memory/generating?id=${encodeURIComponent(resolvedMemoryId)}`);
          return;
        }
        if (next.status === "failed") {
          throw new Error(next.error_message || "The memory spell needs another try.");
        }
        if (active) setMemory(next);
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error ? reason.message : "Could not awaken this memory.",
          );
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [query, router]);

  return (
    <main className="fantasy-world min-h-screen pb-24">
      <nav className="relative z-20 mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Link href="/profile" className="text-xs font-bold uppercase tracking-[.18em] text-brand-gold/65">
          My Universe
        </Link>
      </nav>

      <div className="relative z-10 mx-auto max-w-5xl px-5 py-10 sm:px-8">
        {memory?.result_image_url ? (
          <>
            <MemoryPreview
              imageUrl={memory.result_image_url}
              memoryId={memory.id}
              downloadUrl={`/api/memories/${encodeURIComponent(memory.id)}/download`}
              companionName={memory.pet_name}
              scene={memory.scene}
              mediaType={memory.media_type}
              formName={ariaForm?.formName}
              formSymbol={ariaForm?.symbol}
              zodiac={zodiac}
              format={memory.format}
              hdUnlocked={memory.hd_unlocked}
              paymentsEnabled={memory.payments_enabled}
              freeUnlockMode={memory.free_unlock_mode}
              video={{
                video_status: memory.video_status,
                video_url: memory.video_url,
                video_error_message: memory.video_error_message,
                video_unlocked: memory.video_unlocked,
              }}
            />
          </>
        ) : error ? (
          <section className="mx-auto mt-20 max-w-lg rounded-[2.5rem] border border-white/10 bg-white/[.045] p-9 text-center backdrop-blur-xl">
            <Sparkles className="mx-auto text-brand-gold" />
            <h1 className="mt-5 font-display text-3xl font-bold">
              This memory needs another spark
            </h1>
            <p className="mt-4 leading-7 text-white/48">{error}</p>
            <MagicButton href="/memory/create" className="mt-7">
              Create another memory
            </MagicButton>
          </section>
        ) : (
          <div className="grid min-h-[560px] place-items-center text-center">
            <div>
              <Sparkles className="mx-auto animate-pulse text-brand-gold" />
              <p className="mt-4 text-white/45">Awakening your adventure...</p>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
