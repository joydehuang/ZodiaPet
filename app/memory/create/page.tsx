"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { PetOrb } from "@/components/pet-orb";
import { GeneratedPet } from "@/lib/pet-generation";
import { SCENES, SceneType } from "@/lib/memory";
import {
  buildIdentityReferenceSheet,
  createPetReferenceImage,
} from "@/lib/pet-identity/client";

type Pet = GeneratedPet & { owner: string; reference_image?: string };

function cachePet(pet: Pet) {
  const serialized = JSON.stringify(pet);
  for (const storage of [sessionStorage, localStorage]) {
    storage.setItem("zodiapet-result", serialized);
    storage.setItem(`zodiapet-pet-${pet.id}`, serialized);
    storage.setItem("zodiapet-latest-id", pet.id);
  }
}

async function persistLegacyIdentity(pet: Pet) {
  const reference = await createPetReferenceImage(pet.animal);
  const form = new FormData();
  form.set("pet", JSON.stringify(pet));
  form.set("reference", reference, `${pet.id}.png`);
  const response = await fetch("/api/pets", { method: "POST", body: form });
  const value = await response.json();
  if (!response.ok) {
    throw new Error(value.error || "Could not save companion identity.");
  }
  return value as Pet;
}

export default function MemoryCreatePage() {
  const router = useRouter();
  const query = useSearchParams();
  const queryPetId = query.get("petId");
  const [pet, setPet] = useState<Pet | null>(null);
  const [scene, setScene] = useState<SceneType | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingIdentity, setLoadingIdentity] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const id =
          queryPetId ||
          localStorage.getItem("zodiapet-latest-id") ||
          sessionStorage.getItem("zodiapet-latest-id");
        const raw = id
          ? localStorage.getItem(`zodiapet-pet-${id}`) ||
            sessionStorage.getItem(`zodiapet-pet-${id}`)
          : localStorage.getItem("zodiapet-result") ||
            sessionStorage.getItem("zodiapet-result");

        if (id) {
          const response = await fetch(`/api/pets/${encodeURIComponent(id)}`, {
            cache: "no-store",
          });
          if (response.ok) {
            const persisted = (await response.json()) as Pet;
            if (active) {
              cachePet(persisted);
              setPet(persisted);
            }
            return;
          }
        }

        if (raw) {
          const migrated = await persistLegacyIdentity(JSON.parse(raw) as Pet);
          if (active) {
            cachePet(migrated);
            setPet(migrated);
          }
        }
      } catch (reason) {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Could not load companion identity.",
          );
        }
      } finally {
        if (active) setLoadingIdentity(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [queryPetId]);

  function pick(next?: File) {
    if (!next) return;
    if (
      !next.type.match(/^image\/(jpeg|png|webp)$/) ||
      next.size > 10 * 1024 * 1024
    ) {
      setError("Choose a JPG, PNG or WebP under 10 MB.");
      return;
    }
    setFile(next);
    setPreview(URL.createObjectURL(next));
    setError("");
  }

  async function generate() {
    if (!pet || !scene || !file) return;
    setBusy(true);
    setError("");
    try {
      const referenceUrl =
        pet.reference_image ||
        `/api/pets/${encodeURIComponent(pet.id)}/reference`;
      const generationSource = await buildIdentityReferenceSheet(
        file,
        referenceUrl,
      );
      const form = new FormData();
      form.set("photo", file);
      form.set(
        "generationSource",
        generationSource,
        `${pet.id}-identity-reference.jpg`,
      );
      form.set("scene", scene);
      form.set("petId", pet.id);
      const response = await fetch("/api/memories", {
        method: "POST",
        body: form,
      });
      const memory = await response.json();
      if (!response.ok) {
        throw new Error(memory.error || "Could not create memory.");
      }
      router.push(`/memory/result/${memory.id}`);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not create memory.",
      );
      setBusy(false);
    }
  }

  if (loadingIdentity) {
    return (
      <main className="reveal-world grid min-h-screen place-items-center text-center">
        <div>
          <Sparkles className="mx-auto animate-spin text-violet-300" />
          <p className="mt-4 text-white/55">Loading your companion&apos;s Pet DNA...</p>
        </div>
      </main>
    );
  }

  if (!pet) {
    return (
      <main className="reveal-world grid min-h-screen place-items-center px-5 text-center">
        <div>
          <Sparkles className="mx-auto text-violet-300" />
          <p className="mt-4">Create your companion first.</p>
          {error && <p className="mt-2 text-sm text-rose-200">{error}</p>}
          <a href="/create" className="mt-4 inline-block text-violet-200">
            Adopt a pet →
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="reveal-world min-h-screen pb-20">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <span className="text-xs uppercase tracking-widest text-violet-300">
          AI Memory Studio
        </span>
      </nav>
      <div className="mx-auto max-w-5xl px-5 pt-5">
        <a
          href={`/pet/${pet.id}`}
          className="flex items-center gap-2 text-sm text-white/45"
        >
          <ArrowLeft size={15} /> Back to {pet.pet_name}
        </a>
        <header className="mx-auto mt-9 max-w-2xl text-center">
          <div className="magic-pill">
            <Sparkles size={13} /> A moment made for two
          </div>
          <h1 className="mt-5 font-display text-4xl font-bold sm:text-5xl">
            Create Your First Memory ✨
          </h1>
          <p className="mt-4 text-lg text-white/50">
            Bring your cosmic companion into your world.
          </p>
          <p className="mt-3 inline-flex items-center gap-2 text-xs text-emerald-200/70">
            <ShieldCheck size={14} /> {pet.pet_name}&apos;s identity is locked
          </p>
        </header>

        <section className="mt-14">
          <Step n="1" title="Choose a scene" />
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Object.entries(SCENES).map(([id, item], index) => (
              <motion.button
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
                key={id}
                onClick={() => setScene(id as SceneType)}
                className={`relative min-h-48 rounded-[1.5rem] border p-4 text-left transition ${
                  scene === id
                    ? "border-violet-300/60 bg-violet-400/15 shadow-[0_0_35px_rgba(139,92,246,.2)]"
                    : "border-white/10 bg-white/[.04] hover:bg-white/[.08]"
                }`}
              >
                <span className="text-4xl">{item.emoji}</span>
                <strong className="mt-7 block font-display">{item.name}</strong>
                <small className="mt-2 block leading-5 text-white/40">
                  {item.description}
                </small>
                {scene === id && (
                  <Check
                    className="absolute right-3 top-3 text-violet-200"
                    size={17}
                  />
                )}
              </motion.button>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <Step n="2" title="Upload your photo" />
          <div className="mt-5 grid gap-5 rounded-[2rem] border border-white/10 bg-white/[.035] p-5 sm:grid-cols-[1fr_230px] sm:p-7">
            <label className="grid min-h-64 cursor-pointer place-items-center overflow-hidden rounded-[1.5rem] border border-dashed border-violet-300/25 bg-violet-400/[.04] text-center">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => pick(event.target.files?.[0])}
              />
              {preview ? (
                <div className="relative h-full min-h-64 w-full">
                  <Image
                    src={preview}
                    alt="Photo preview"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ) : (
                <div>
                  <ImagePlus className="mx-auto text-violet-300" />
                  <strong className="mt-3 block">Choose a portrait</strong>
                  <small className="mt-2 block text-white/35">
                    JPG, PNG or WebP · Max 10 MB
                  </small>
                </div>
              )}
            </label>
            <aside className="flex flex-col justify-center">
              <PetOrb animal={pet.animal} className="mx-auto w-32" />
              <p className="mt-4 text-center font-bold">You + {pet.pet_name}</p>
              <div className="mt-5 rounded-xl bg-white/[.04] p-4 text-xs leading-6 text-white/45">
                <strong className="text-white/70">For best results:</strong>
                <br />✓ Face clearly visible
                <br />✓ Good lighting
                <br />✓ One person
              </div>
            </aside>
          </div>
        </section>

        {error && (
          <p className="mt-6 rounded-xl border border-rose-400/20 bg-rose-400/10 p-4 text-center text-sm text-rose-200">
            {error}
          </p>
        )}
        <div className="mt-10 text-center">
          <button
            disabled={!scene || !file || busy}
            onClick={generate}
            className="magic-button min-w-64 disabled:opacity-40"
          >
            {busy ? (
              <>
                <Sparkles className="animate-spin" size={17} /> Preparing your
                identity-locked memory...
              </>
            ) : (
              <>
                Generate AI Memory <ArrowRight size={17} />
              </>
            )}
          </button>
          <p className="mt-3 text-xs text-white/30">
            Generation may take one or two minutes.
          </p>
        </div>
      </div>
    </main>
  );
}

function Step({ n, title }: { n: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-8 place-items-center rounded-full bg-violet-400/15 text-xs font-bold text-violet-200">
        {n}
      </span>
      <h2 className="font-display text-xl font-bold">{title}</h2>
    </div>
  );
}
