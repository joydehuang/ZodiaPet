"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Film,
  LoaderCircle,
  Play,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import {
  getGuestCompanionSnapshot,
  getOrCreateMvpUserId,
  getPendingCompanion,
  getSavedCompanion,
} from "@/lib/companion-storage";
import type { PublicAiMemory } from "@/lib/memories/types";
import { SCENES } from "@/lib/memory";
import { SocialShare } from "@/components/SocialShare";

type ProfileCompanion = {
  id: string;
  name: string;
  type: string;
  image_url: string;
  zodiac: string | null;
  birthday: string | null;
  created_at: string;
  status: string;
};
type ProfileData = {
  companions: ProfileCompanion[];
  memories: PublicAiMemory[];
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [featuredId, setFeaturedId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const saved = getSavedCompanion();
    const pending = getPendingCompanion();
    const guest = getGuestCompanionSnapshot();
    const companionIds = [
      saved?.companion.id,
      pending?.id,
      guest?.companion_id,
    ].filter(
      (id, index, all): id is string =>
        Boolean(id) && all.indexOf(id) === index,
    );
    const localCompanion = saved?.companion || pending;
    const localCompanions: ProfileCompanion[] = localCompanion
      ? [
          {
            id: localCompanion.id,
            name: localCompanion.name,
            type: localCompanion.species,
            image_url: localCompanion.image,
            zodiac: localCompanion.zodiac,
            birthday: localCompanion.birthDate || null,
            created_at: localCompanion.created_at,
            status: "Your First Companion",
          },
        ]
      : guest
        ? [
            {
              id: guest.companion_id,
              name: guest.companion_name,
              type: "Celestial Dragon",
              image_url: guest.image_reference,
              zodiac: guest.zodiac,
              birthday: null,
              created_at: guest.created_at,
              status: "Your First Companion",
            },
          ]
        : [];
    fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: saved?.user.id || getOrCreateMvpUserId(),
        companionIds,
      }),
    })
      .then(async (response) => {
        const value = await response.json();
        if (!response.ok) {
          throw new Error(value.error || "Your universe could not be opened.");
        }
        if (active) {
          const serverProfile = value as ProfileData;
          const companions = [...serverProfile.companions];
          localCompanions.forEach((localCompanion) => {
            if (!companions.some((item) => item.id === localCompanion.id)) {
              companions.push(localCompanion);
            }
          });
          const next = { ...serverProfile, companions };
          setProfile(next);
          setFeaturedId((current) => current || next.companions[0]?.id || "");
        }
      })
      .catch((reason) => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Your universe could not be opened.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const companion =
    profile?.companions.find((item) => item.id === featuredId) ||
    profile?.companions[0];
  const companionMemories =
    profile?.memories.filter(
      (memory) => !companion || memory.pet_id === companion.id,
    ) || [];
  const photos =
    companionMemories.filter((memory) => memory.media_type === "photo");
  const videos =
    companionMemories.filter((memory) => memory.media_type === "video");

  return (
    <main className="fantasy-world min-h-screen overflow-hidden pb-24">
      <Navbar />
      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-8 sm:px-8">
        {!profile && !error ? (
          <div className="grid min-h-[70vh] place-items-center text-center">
            <div>
              <LoaderCircle className="mx-auto animate-spin text-brand-gold" />
              <p className="mt-4 text-sm text-white/40">
                Gathering your constellation...
              </p>
            </div>
          </div>
        ) : error ? (
          <section className="mx-auto mt-20 max-w-xl text-center">
            <Sparkles className="mx-auto text-rose-200" />
            <h1 className="mt-5 font-display text-3xl font-bold">
              The stars could not align
            </h1>
            <p className="mt-3 text-white/45">{error}</p>
          </section>
        ) : profile ? (
          <>
            <CompanionOverview
              companion={companion}
              companions={profile.companions}
              companionCount={profile.companions.length}
              memoryCount={companionMemories.length}
              onSelect={setFeaturedId}
            />

            <GallerySection
              eyebrow="A scrapbook written in starlight"
              title="My Magical Photos ✨"
              subtitle="Moments captured with your companion."
            >
              {photos.length ? (
                <div className="flex flex-wrap justify-center gap-5 sm:justify-start">
                  {photos.map((memory) => (
                    <PhotoTile key={memory.id} memory={memory} />
                  ))}
                </div>
              ) : (
                <EmptyGallery companionId={companion?.id} kind="photo" />
              )}
            </GallerySection>

            <GallerySection
              eyebrow="Stories that learned to move"
              title="My Magical Videos 🎬"
              subtitle="Moments brought to life."
            >
              {videos.length ? (
                <div className="flex flex-wrap justify-center gap-5 sm:justify-start">
                  {videos.map((memory) => (
                    <VideoTile key={memory.id} memory={memory} />
                  ))}
                </div>
              ) : (
                <EmptyGallery companionId={companion?.id} kind="video" />
              )}
            </GallerySection>

          </>
        ) : null}
      </div>
    </main>
  );
}

function CompanionOverview({
  companion,
  companions,
  companionCount,
  memoryCount,
  onSelect,
}: {
  companion?: ProfileCompanion;
  companions: ProfileCompanion[];
  companionCount: number;
  memoryCount: number;
  onSelect: (id: string) => void;
}) {
  if (!companion) {
    return (
      <section className="grid min-h-[620px] place-items-center text-center">
        <div>
          <Sparkles className="mx-auto text-brand-gold" size={32} />
          <h1 className="mt-5 font-display text-4xl font-bold">
            Your magical universe is waiting ✨
          </h1>
          <Link href="/discover" className="magic-button mt-7">
            Find My Companion
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-[2.6rem] border border-brand-gold/15 bg-white/[.025] p-5 shadow-[0_30px_100px_rgba(0,0,0,.32)] sm:p-8">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_35%,rgba(139,92,246,.2),transparent_38%),radial-gradient(circle_at_20%_0%,rgba(255,215,106,.12),transparent_36%)]" />
      <div className="relative">
        <h1 className="flex flex-wrap items-center gap-3 font-display text-4xl font-bold sm:text-5xl">
          <span>
            My <span className="magic-text">Universe</span>
          </span>
          <Sparkles
            className="text-brand-gold drop-shadow-[0_0_14px_rgba(255,215,106,.55)]"
            size={38}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </h1>
        <div className="mt-6 grid items-center gap-7 lg:grid-cols-[minmax(280px,.8fr)_1.2fr]">
          <div className="relative mx-auto aspect-[4/3] w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/12 bg-brand-cosmic">
            <img
              src={companion.image_url}
              alt={companion.name}
              className="absolute inset-0 size-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-cosmic/55 via-transparent to-violet-500/5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-brand-gold/60">
              Featured Companion
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
              {companion.name}
            </h2>
            <p className="mt-1 text-lg text-violet-200/75">{companion.type}</p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/38">
              <span>{companion.zodiac || "Celestial"}</span>
              <span>{companion.status}</span>
              <span>Awakened {dateLabel(companion.created_at)}</span>
            </div>
            <p className="mt-5 max-w-lg leading-7 text-white/45">
              Every companion has a story. Every memory becomes a chapter.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <Link href="/companion" className="magic-button h-11 px-5 text-sm">
                View Companion <ArrowRight size={15} />
              </Link>
              <p className="text-xs font-bold uppercase tracking-[.15em] text-white/30">
                {memoryCount} {memoryCount === 1 ? "Memory" : "Memories"}
                <span className="mx-2 text-brand-gold/40">•</span>
                {companionCount}{" "}
                {companionCount === 1 ? "Companion" : "Companions"}
              </p>
            </div>
          </div>
        </div>
        <div className="mt-7 border-t border-white/8 pt-5">
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/30">
            My Companions
          </p>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
            {companions.map((item) => {
              const selected = item.id === companion.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(item.id)}
                  className={`flex shrink-0 items-center gap-3 rounded-2xl border p-2 pr-4 text-left transition ${
                    selected
                      ? "border-brand-gold/45 bg-brand-gold/10"
                      : "border-white/10 bg-white/[.035] hover:border-white/20"
                  }`}
                >
                  <img
                    src={item.image_url}
                    alt=""
                    className="size-11 rounded-xl object-cover"
                  />
                  <span>
                    <span className="block text-sm font-bold">{item.name}</span>
                    <span className="mt-0.5 block text-[10px] text-white/35">
                      {item.type}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function GallerySection({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-14 sm:mt-16">
      <header className="mb-6 sm:mb-8">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-brand-gold/55">
          {eyebrow}
        </p>
        <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
          {title}
        </h2>
        <p className="mt-3 text-white/40">{subtitle}</p>
      </header>
      {children}
    </section>
  );
}

function PhotoTile({ memory }: { memory: PublicAiMemory }) {
  const image = memory.preview_image_url || memory.result_image_url;
  return (
    <article className="relative h-[400px] w-[300px] max-w-full">
      <Link
        href={`/memory/${encodeURIComponent(memory.id)}`}
        className="group block size-full overflow-hidden rounded-[1.4rem] border border-white/10 bg-white/[.035] sm:rounded-[2rem]"
      >
        <div className="relative size-full">
        {image ? (
          <img
            src={image}
            alt={`Memory with ${memory.pet_name}`}
            className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.035]"
          />
        ) : (
          <div className="grid size-full place-items-center">
            <Sparkles className="text-brand-gold/40" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-cosmic/90 via-transparent to-transparent opacity-75 transition group-hover:opacity-100" />
        <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-brand-cosmic/65 px-2.5 py-1 text-[8px] font-bold tracking-[.18em] backdrop-blur-md sm:left-4 sm:top-4">
          PHOTO
        </span>
        <div className="absolute inset-x-4 bottom-4 translate-y-1 transition group-hover:translate-y-0 sm:inset-x-5 sm:bottom-5">
          <p className="font-display text-sm font-bold sm:text-lg">
            {SCENES[memory.scene]?.name || "Magical Adventure"}
          </p>
          <p className="mt-1 text-[9px] text-white/40 sm:text-xs">
            {dateLabel(memory.created_at)}
          </p>
          <p className="mt-2 hidden text-xs font-bold text-brand-gold opacity-0 transition group-hover:opacity-100 sm:block">
            View Memory →
          </p>
        </div>
        </div>
      </Link>
      <SocialShare
        title={`${memory.pet_name}'s magical photo memory`}
        text={`A magical ZodiaPet moment with ${memory.pet_name}.`}
        url={`/memory/${encodeURIComponent(memory.id)}`}
        imageUrl={image || undefined}
        memoryId={memory.id}
        companionName={memory.pet_name}
        label="Share"
        className="absolute right-3 top-3 z-10 h-8 border-white/15 bg-brand-cosmic/70 px-3 text-[10px] backdrop-blur-md sm:right-4 sm:top-4"
      />
    </article>
  );
}

function VideoTile({ memory }: { memory: PublicAiMemory }) {
  const hasVideo = memory.video_status === "succeeded" && memory.video_url;
  return (
    <article className="relative h-[400px] w-[300px] max-w-full">
      <Link
        href={`/memory/${encodeURIComponent(memory.id)}`}
        className="group block size-full overflow-hidden rounded-[2.2rem] border border-white/10 bg-brand-cosmic shadow-[0_25px_80px_rgba(0,0,0,.3)]"
      >
        <div className="relative size-full overflow-hidden">
        {hasVideo ? (
          <video
            src={`${memory.video_url!}#t=0.1`}
            muted
            playsInline
            preload="auto"
            className="size-full object-cover transition duration-700 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="grid size-full place-items-center bg-[radial-gradient(circle_at_50%_50%,rgba(139,92,246,.18),transparent_55%)] text-center">
            <div>
              <LoaderCircle className="mx-auto animate-spin text-violet-200/55" size={34} />
              <p className="mt-4 text-xs font-bold uppercase tracking-[.17em] text-white/35">
                {memory.video_status === "failed"
                  ? "Video needs another try"
                  : "Creating your video"}
              </p>
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-brand-cosmic/90 via-transparent to-black/10" />
        <span className="absolute left-5 top-5 rounded-full border border-white/15 bg-brand-cosmic/70 px-3 py-1.5 text-[9px] font-bold tracking-[.18em] backdrop-blur-md">
          VIDEO
        </span>
        {hasVideo ? (
          <span className="absolute right-5 top-16 rounded-full bg-black/55 px-3 py-1.5 text-[10px] font-bold backdrop-blur-md">
            0:05
          </span>
        ) : null}
        {hasVideo ? (
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid size-16 place-items-center rounded-full border border-white/20 bg-brand-cosmic/65 text-brand-gold shadow-[0_0_45px_rgba(255,215,106,.18)] backdrop-blur-md transition group-hover:scale-110">
              <Play size={23} fill="currentColor" />
            </span>
          </span>
        ) : null}
        <div className="absolute inset-x-6 bottom-5">
          <p className="font-display text-xl font-bold">
            {SCENES[memory.scene]?.name || "Magical Adventure"}
          </p>
          <p className="mt-1 text-xs text-white/40">
            {dateLabel(memory.created_at)}
          </p>
        </div>
        </div>
      </Link>
      <SocialShare
        title={`${memory.pet_name}'s magical video memory`}
        text={`A magical ZodiaPet video adventure with ${memory.pet_name}.`}
        url={`/memory/${encodeURIComponent(memory.id)}`}
        memoryId={memory.id}
        companionName={memory.pet_name}
        includeVideoChannels
        label="Share"
        className="absolute right-5 top-5 z-10 h-9 border-white/15 bg-brand-cosmic/70 px-3 text-[10px] backdrop-blur-md"
      />
    </article>
  );
}

function EmptyGallery({
  companionId,
  kind,
}: {
  companionId?: string;
  kind: "photo" | "video";
}) {
  return (
    <div className="grid min-h-72 place-items-center rounded-[2.5rem] border border-dashed border-white/12 bg-white/[.025] px-6 text-center">
      <div>
        {kind === "photo" ? (
          <Camera className="mx-auto text-brand-gold/45" size={32} />
        ) : (
          <Film className="mx-auto text-violet-200/45" size={32} />
        )}
        <h3 className="mt-5 font-display text-2xl font-bold">
          Your first magical {kind === "photo" ? "memory" : "video"} is waiting ✨
        </h3>
        <Link
          href={
            companionId
              ? `/memory/create?petId=${encodeURIComponent(companionId)}`
              : "/memory/create"
          }
          className="magic-button mt-6"
        >
          Create Memory
        </Link>
      </div>
    </div>
  );
}
