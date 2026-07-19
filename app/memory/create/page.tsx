"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { MagicButton } from "@/components/MagicButton";
import { PhotoUploader } from "@/components/memory/PhotoUploader";
import { SceneSelector } from "@/components/memory/SceneSelector";
import { AriaFormDisplay } from "@/components/pet/AriaFormDisplay";
import { AriaElement } from "@/data/aria-forms";
import { getSavedCompanion } from "@/lib/companion-storage";
import { SceneType } from "@/lib/memory";
import { getZodiacElement } from "@/lib/pet/zodiac-element";

type MemoryCompanion = {
  id: string;
  name: string;
  species: string;
  traits: string[];
  image: string;
  imagePosition?: string;
  imageFilter?: string;
  referenceImage?: string;
  zodiac: string;
  starForm: AriaElement;
  formName: string;
  formDescription: string;
  formBackgroundImage: string;
};

function normalizePersistedCompanion(value: Record<string, unknown>): MemoryCompanion | null {
  const id = value.id;
  const name = value.pet_name || value.name;
  const species = value.species;
  const personality = value.personality_traits || value.personality;
  const referenceImage = value.reference_image;
  const zodiac = value.zodiac;
  if (
    typeof id !== "string" ||
    typeof name !== "string" ||
    typeof species !== "string" ||
    !Array.isArray(personality) ||
    typeof referenceImage !== "string" ||
    typeof zodiac !== "string"
  ) {
    return null;
  }
  const affinity = getZodiacElement(zodiac);
  return {
    id,
    name,
    species,
    traits: personality.filter((trait): trait is string => typeof trait === "string"),
    image: referenceImage,
    referenceImage,
    zodiac: affinity.zodiac,
    starForm: affinity.element,
    formName: affinity.ariaForm.formName,
    formDescription: affinity.ariaForm.description,
    formBackgroundImage: affinity.ariaForm.backgroundImage,
  };
}

export default function MemoryCreatePage() {
  const router = useRouter();
  const query = useSearchParams();
  const queryCompanionId = query.get("petId");
  const [companion, setCompanion] = useState<MemoryCompanion | null>(null);
  const [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [scene, setScene] = useState<SceneType | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadCompanion() {
      try {
        if (queryCompanionId) {
          const response = await fetch(
            `/api/pets/${encodeURIComponent(queryCompanionId)}`,
            { cache: "no-store" },
          );
          if (response.ok) {
            const persisted = normalizePersistedCompanion(await response.json());
            if (active && persisted) {
              setCompanion(persisted);
              return;
            }
          }
        }

        const saved = getSavedCompanion();
        if (active && saved) {
          setCompanion({
            id: saved.companion.id,
            name: saved.companion.name,
            species: saved.companion.species,
            traits: [...saved.companion.traits],
            image: saved.companion.image,
            imagePosition: saved.companion.imagePosition,
            imageFilter: saved.companion.imageFilter,
            zodiac: saved.companion.zodiac,
            starForm: saved.companion.starForm,
            formName: saved.companion.formName,
            formDescription: saved.companion.formDescription,
            formBackgroundImage: saved.companion.formBackgroundImage,
          });
        }
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Your companion could not enter the memory studio.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadCompanion();
    return () => {
      active = false;
    };
  }, [queryCompanionId]);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  function choosePhoto(next: File) {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(next);
    setPhotoPreview(URL.createObjectURL(next));
    setError("");
  }

  async function ensureIdentity(current: MemoryCompanion) {
    if (current.referenceImage) return current.referenceImage;

    const { createCompanionReferenceImage } = await import(
      "@/lib/pet-identity/client"
    );
    const reference = await createCompanionReferenceImage(current);
    const form = new FormData();
    form.set(
      "pet",
      JSON.stringify({
        id: current.id,
        pet_name: current.name,
        name: current.name,
        species: current.species,
        appearance_config: {
          species: current.species,
          visual_identity:
            "Aria, the exact recurring golden baby dragon shown in the reference image",
          body_color: "golden",
          wings: "purple galaxy wings",
          eyes: "large expressive eyes",
          accessory: "crystal necklace",
          proportions: "cute baby proportions",
        },
        personality_traits: current.traits,
        zodiac: current.zodiac,
        star_form: current.starForm,
        form_name: current.formName,
        form_description: current.formDescription,
        form_background_image: current.formBackgroundImage,
        reference_image: current.image,
      }),
    );
    form.set("reference", reference, `${current.id}-reference.png`);
    const response = await fetch("/api/pets", { method: "POST", body: form });
    const value = await response.json();
    if (!response.ok || typeof value.reference_image !== "string") {
      throw new Error(value.error || "Could not lock your companion identity.");
    }
    return value.reference_image as string;
  }

  async function createMemory() {
    if (!companion || !photo || !scene || creating) return;
    setCreating(true);
    setError("");
    try {
      const { buildIdentityReferenceSheet } = await import(
        "@/lib/pet-identity/client"
      );
      const referenceImage = await ensureIdentity(companion);
      const generationSource = await buildIdentityReferenceSheet(
        photo,
        referenceImage,
      );
      const form = new FormData();
      form.set("photo", photo);
      form.set(
        "generationSource",
        generationSource,
        `${companion.id}-memory-source.jpg`,
      );
      form.set("scene", scene);
      form.set("petId", companion.id);
      const response = await fetch("/api/memories", {
        method: "POST",
        body: form,
      });
      const memory = await response.json();
      if (!response.ok || typeof memory.id !== "string") {
        throw new Error(memory.error || "Could not open the memory doorway.");
      }
      sessionStorage.setItem("zodiapet-current-memory-id", memory.id);
      router.push(`/memory/generating?id=${encodeURIComponent(memory.id)}`);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The memory doorway could not open. Please try again.",
      );
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <main className="fantasy-world grid min-h-screen place-items-center text-center">
        <div>
          <Sparkles className="mx-auto animate-pulse text-brand-gold" />
          <p className="mt-4 text-white/50">Inviting your companion...</p>
        </div>
      </main>
    );
  }

  if (!companion) {
    return (
      <main className="fantasy-world grid min-h-screen place-items-center px-5 text-center">
        <div>
          <Sparkles className="mx-auto text-brand-gold" />
          <h1 className="mt-5 font-display text-3xl font-bold">
            Your companion is still waiting.
          </h1>
          <p className="mt-3 text-white/45">Meet and save your companion first.</p>
          <MagicButton href="/discover" className="mt-7">
            Begin the discovery <ArrowRight size={17} />
          </MagicButton>
        </div>
      </main>
    );
  }

  return (
    <main className="fantasy-world min-h-screen pb-24">
      <nav className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <span className="text-xs font-bold uppercase tracking-[.2em] text-brand-gold/70">
          Memory Journey
        </span>
      </nav>

      <div className="relative z-10 mx-auto max-w-5xl px-5 pt-8 sm:px-8">
        <header className="mx-auto max-w-2xl text-center">
          <div className="magic-pill"><Sparkles size={13} /> A moment made for two</div>
          <h1 className="mt-5 font-display text-4xl font-bold sm:text-6xl">
            Create Your First Memory ✨
          </h1>
          <p className="mt-4 text-lg text-white/52">
            Bring your companion into your real world.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-xs text-emerald-200/70">
            <ShieldCheck size={14} /> {companion.name}&apos;s identity will stay the same
          </p>
        </header>

        <section className="mt-14">
          <Step number="1" title="Share a photo from your world" />
          <div className="mt-5 grid gap-5 rounded-[2.4rem] border border-white/10 bg-white/[.035] p-5 backdrop-blur-xl sm:p-7 lg:grid-cols-[1fr_280px]">
            <PhotoUploader
              file={photo}
              previewUrl={photoPreview}
              onChange={choosePhoto}
              onError={setError}
            />
            <aside className="flex flex-col justify-center rounded-[1.8rem] border border-brand-gold/10 bg-brand-gold/[.035] p-5">
              <AriaFormDisplay
                ariaImage={companion.image}
                ariaName={companion.name}
                element={companion.starForm}
                className="mx-auto aspect-square w-full max-w-44 rounded-[1.6rem] border border-brand-gold/15"
              />
              <p className="mt-4 text-center font-display text-lg font-bold">
                You + {companion.name}
              </p>
              <div className="mt-5 rounded-2xl bg-white/[.04] p-4 text-xs leading-6 text-white/42">
                <strong className="text-white/70">For the best magic:</strong>
                <br />✓ Face clearly visible
                <br />✓ Good lighting
                <br />✓ One person
              </div>
            </aside>
          </div>
        </section>

        <section className="mt-14">
          <Step number="2" title="Choose your fantasy world" />
          <div className="mt-5">
            <SceneSelector selected={scene} onSelect={setScene} />
          </div>
        </section>

        {error && (
          <p className="mt-7 rounded-2xl border border-rose-300/20 bg-rose-300/[.08] p-4 text-center text-sm text-rose-100">
            {error}
          </p>
        )}

        <div className="mt-10 text-center">
          <MagicButton
            onClick={createMemory}
            disabled={!photo || !scene || creating}
            className="min-w-64 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {creating ? (
              <><Sparkles className="animate-spin" size={17} /> Opening the doorway...</>
            ) : (
              <>Generate Memory Preview <ArrowRight size={17} /></>
            )}
          </MagicButton>
          <p className="mt-3 text-xs text-white/30">
            Your photo is used only to create this memory.
          </p>
        </div>
      </div>
    </main>
  );
}

function Step({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-9 place-items-center rounded-full border border-brand-gold/20 bg-brand-gold/[.08] text-xs font-bold text-brand-gold">
        {number}
      </span>
      <h2 className="font-display text-xl font-bold sm:text-2xl">{title}</h2>
      <Check className="ml-auto text-white/15" size={18} />
    </div>
  );
}
