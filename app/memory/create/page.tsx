"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Check,
  Film,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { MagicButton } from "@/components/MagicButton";
import { PhotoUploader } from "@/components/memory/PhotoUploader";
import { SceneSelector } from "@/components/memory/SceneSelector";
import { AriaFormDisplay } from "@/components/pet/AriaFormDisplay";
import { AriaElement } from "@/data/aria-forms";
import {
  ensureAriaForMemoryStudio,
  getOrCreateMvpUserId,
} from "@/lib/companion-storage";
import {
  createDefaultAriaCompanion,
  GeneratedCompanion,
} from "@/lib/pet/generator";
import { MemoryMediaType, SCENES, SceneType } from "@/lib/memory";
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

type MemoryQuota = {
  enabled: boolean;
  limit: number;
  claimed: number;
  remaining: number;
};

function toMemoryCompanion(companion: GeneratedCompanion): MemoryCompanion {
  return {
    id: companion.id,
    name: companion.name,
    species: companion.species,
    traits: [...companion.traits],
    image: companion.image,
    imagePosition: companion.imagePosition,
    imageFilter: companion.imageFilter,
    zodiac: companion.zodiac,
    starForm: companion.starForm,
    formName: companion.formName,
    formDescription: companion.formDescription,
    formBackgroundImage: companion.formBackgroundImage,
  };
}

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
  const [mediaType, setMediaType] = useState<MemoryMediaType>("photo");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [quota, setQuota] = useState<MemoryQuota | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/memories/quota", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((value) => {
        if (active && value) setQuota(value as MemoryQuota);
      })
      .catch(() => {
        // The server still enforces quota if this optional indicator fails.
      });
    return () => {
      active = false;
    };
  }, []);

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

        let next: GeneratedCompanion | null = null;
        try {
          next = ensureAriaForMemoryStudio()?.companion ?? null;
        } catch {
          next = null;
        }
        if (!next) next = createDefaultAriaCompanion();
        if (active) setCompanion(toMemoryCompanion(next));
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
      await ensureIdentity(companion);
      const form = new FormData();
      form.set("photo", photo);
      form.set("scene", scene);
      form.set("petId", companion.id);
      form.set("mediaType", mediaType);
      form.set("ownerId", getOrCreateMvpUserId());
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
            Choose Your Magical Moment ✨
          </h1>
          <p className="mt-4 text-lg text-white/52">
            {companion.name} is ready. Choose the moment where your story begins.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-xs text-emerald-200/70">
            <ShieldCheck size={14} /> {companion.name} remains unmistakably yours in every memory
          </p>
        </header>

        <section className="mt-14">
          <Step number="1" title="Choose Your Magical Moment" />
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/45">
            {companion.name} is here in {companion.formName}. Choose the moment you want to share together.
          </p>
          <div className="mt-6">
            <SceneSelector selected={scene} onSelect={setScene} />
          </div>

          {scene ? (
            <div className="mt-6 grid items-center gap-4 rounded-[2rem] border border-brand-gold/20 bg-brand-gold/[.055] p-5 shadow-[0_0_45px_rgba(255,215,106,.06)] sm:grid-cols-[1fr_auto_1fr] sm:p-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/35">
                  Companion Identity
                </p>
                <p className="mt-2 font-display text-xl font-bold">
                  {companion.name} · {companion.formName}
                </p>
              </div>
              <ArrowRight className="hidden text-brand-gold sm:block" size={22} />
              <div className="sm:text-right">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-brand-gold/65">
                  Memory Scene
                </p>
                <p className="mt-2 font-display text-xl font-bold text-brand-gold">
                  {SCENES[scene].name}
                </p>
              </div>
            </div>
          ) : null}
        </section>

        <section className="mt-14">
          <Step number="2" title="Create Your First Adventure" />
          <div className="mt-5 grid gap-5 rounded-[2.4rem] border border-white/10 bg-white/[.035] p-5 backdrop-blur-xl sm:p-7 lg:grid-cols-[1fr_280px]">
            <PhotoUploader
              file={photo}
              previewUrl={photoPreview}
              companionName={companion.name}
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
              <p className="mt-4 text-center text-[10px] font-bold uppercase tracking-[.18em] text-brand-gold/65">
                Your Companion
              </p>
              <p className="mt-2 text-center font-display text-xl font-bold">
                {companion.name}
              </p>
              <p className="mt-1 text-center text-xs text-white/40">
                {companion.species}
              </p>
              <div className="mt-5 rounded-2xl bg-white/[.04] p-4 text-xs leading-6 text-white/42">
                <strong className="text-white/70">For the best memory:</strong>
                <ul className="mt-2 space-y-1">
                  <li>✓ Clear face</li>
                  <li>✓ Good lighting</li>
                  <li>✓ One person in photo</li>
                </ul>
              </div>
            </aside>
          </div>
        </section>

        {photo ? (
          <section className="mt-14">
            <Step number="3" title="Choose What To Create" />
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/45">
              Decide whether you want a magical photo or a living video moment with {companion.name}.
            </p>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <MediaTypeCard
                selected={mediaType === "photo"}
                icon={Camera}
                title="Magical Photo Memory"
                description="Create a beautiful fantasy image with your companion."
                benefits={["HD memory image", "Great for saving and sharing"]}
                action="Create Photo Memory"
                onClick={() => setMediaType("photo")}
              />
              <MediaTypeCard
                selected={mediaType === "video"}
                icon={Film}
                title="Magical Video Memory"
                description="Bring your companion to life in a short cinematic moment."
                benefits={[
                  "5-second magical video",
                  "Best for TikTok, Reels, and Stories",
                ]}
                action="Create Video Memory"
                onClick={() => setMediaType("video")}
              />
            </div>
          </section>
        ) : null}

        {error && (
          <p className="mt-7 rounded-2xl border border-rose-300/20 bg-rose-300/[.08] p-4 text-center text-sm text-rose-100">
            {error}
          </p>
        )}

        <div className="mt-10 text-center">
          <MagicButton
            onClick={createMemory}
            disabled={!photo || !scene || creating || quota?.remaining === 0}
            className="min-w-64 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {creating ? (
              <><Sparkles className="animate-spin" size={17} /> Creating your memory...</>
            ) : (
              <>
                {mediaType === "photo"
                  ? "Create Photo Memory ✨"
                  : "Create Video Memory ✨"}
                <ArrowRight size={17} />
              </>
            )}
          </MagicButton>
          <p className="mt-3 text-xs text-white/30">
            Your photo is only used to create your magical memory.
          </p>
          {quota?.enabled ? (
            <p className={`mt-2 text-xs font-semibold ${quota.remaining === 0 ? "text-rose-200" : "text-brand-gold/65"}`}>
              {quota.remaining === 0
                ? "The first 100 early explorer memory spots have been claimed."
                : `${quota.remaining} of ${quota.limit} early explorer memory spots remain.`}
            </p>
          ) : null}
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

function MediaTypeCard({
  selected,
  icon: Icon,
  title,
  description,
  benefits,
  action,
  onClick,
}: {
  selected: boolean;
  icon: typeof Camera;
  title: string;
  description: string;
  benefits: string[];
  action: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`relative rounded-[2rem] border p-6 text-left transition ${
        selected
          ? "border-brand-gold/60 bg-brand-gold/[.09] shadow-[0_0_45px_rgba(255,215,106,.11)]"
          : "border-white/10 bg-white/[.035] hover:border-white/25 hover:bg-white/[.05]"
      }`}
    >
      {selected ? (
        <span className="absolute right-5 top-5 grid size-8 place-items-center rounded-full bg-brand-gold text-brand-cosmic">
          <Check size={16} strokeWidth={3} />
        </span>
      ) : null}
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-gold/10 text-brand-gold">
        <Icon size={23} />
      </span>
      <h3 className="mt-5 font-display text-2xl font-bold">{title}</h3>
      <p className="mt-3 min-h-12 text-sm leading-6 text-white/48">{description}</p>
      <ul className="mt-4 space-y-2 text-sm text-white/65">
        {benefits.map((benefit) => (
          <li key={benefit} className="flex items-center gap-2">
            <Check size={14} className="text-brand-gold" /> {benefit}
          </li>
        ))}
      </ul>
      <span
        className={`mt-6 flex h-11 items-center justify-center rounded-full text-sm font-bold ${
          selected
            ? "bg-brand-gold text-brand-cosmic"
            : "border border-white/15 bg-white/[.04] text-white/70"
        }`}
      >
        {action}
      </span>
    </button>
  );
}
