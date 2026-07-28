import {
  ArrowDown,
  ArrowRight,
  CakeSlice,
  Camera,
  Sparkles,
  Star,
  WandSparkles,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { MysteryCompanionCard, PetCard } from "@/components/PetCard";
import { MagicButton } from "@/components/MagicButton";
import {
  COMPANION_UNIVERSE,
  SECRET_COMPANION,
} from "@/data/companion-universe";

export default function Home() {
  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <Navbar />
      <Hero />

      <section className="relative mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[.24em] text-brand-gold">
            How it works
          </p>
          <h2 className="mt-4 font-display text-3xl font-bold sm:text-4xl">
            From your birthday to a bond of your own
          </h2>
        </div>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 rounded-[2rem] border border-white/[.09] bg-white/[.035] px-5 py-6 backdrop-blur-xl sm:flex-row sm:gap-5 sm:px-8">
          <JourneyStep icon={<CakeSlice size={18} />} label="Birthday" />
          <JourneyArrow />
          <JourneyStep icon={<Sparkles size={18} />} label="Companion Birth" />
          <JourneyArrow />
          <JourneyStep icon={<WandSparkles size={18} />} label="Magical Memories" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="memory-panel relative grid items-center gap-12 overflow-hidden px-7 py-12 sm:px-12 lg:grid-cols-[1fr_.8fr] lg:px-16">
          <div>
            <div className="magic-pill"><Camera size={14} /> AI Memory</div>
            <h2 className="mt-6 font-display text-4xl font-bold sm:text-5xl">
              A future full of <span className="magic-text">shared adventures.</span>
            </h2>
            <p className="mt-5 max-w-lg leading-7 text-white/50">
              Turn your favorite moments into fantasy memories with the same companion by your side.
            </p>
            <div className="mt-6 max-w-lg rounded-2xl border border-brand-gold/20 bg-brand-gold/[.06] p-5">
              <p className="text-xs font-bold uppercase tracking-[.18em] text-brand-gold">
                Simple one-time pricing
              </p>
              <div className="mt-3 flex flex-col gap-2 text-sm text-white/70 sm:flex-row sm:gap-6">
                <span>Share-ready Memory <strong className="text-white">$1.00</strong></span>
                <span>High-resolution download <strong className="text-white">$2.99</strong></span>
              </div>
              <p className="mt-3 text-xs leading-5 text-white/40">
                Preview your generated Memory before choosing a paid option. No subscription.
              </p>
            </div>
            <MagicButton href="/discover" className="mt-8">
              Begin Your Story <ArrowRight size={17} />
            </MagicButton>
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-[2rem] border border-brand-gold/15 bg-gradient-to-br from-brand-purple/25 to-brand-cosmic">
            <img
              src="/pets/aria/aria-happy.png"
              alt="Aria sharing a magical memory"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-cosmic/80 to-transparent" />
            <p className="absolute bottom-5 left-5 text-sm font-bold">Your story, made magical ✨</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <Title
          eyebrow="Companion universe"
          title="More magical companions are waiting beyond the stars"
          copy="A glimpse of the companion universe waiting to be discovered."
        />
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {COMPANION_UNIVERSE.map((companion, index) => (
            <PetCard
              key={companion.key}
              companion={companion}
              index={index}
              compact
            />
          ))}
          <MysteryCompanionCard companion={SECRET_COMPANION} index={5} compact />
        </div>
      </section>

      <section className="px-5 py-24 text-center">
        <Star className="mx-auto text-brand-gold" />
        <h2 className="mt-5 font-display text-4xl font-bold">Your companion is waiting.</h2>
        <p className="mt-3 text-white/45">The stars already know their name.</p>
        <MagicButton href="/discover" className="mt-8">
          Discover My Companion <ArrowRight size={18} />
        </MagicButton>
      </section>

    </main>
  );
}

function JourneyStep({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex min-w-44 items-center justify-center gap-3 rounded-full border border-brand-gold/15 bg-brand-gold/[.055] px-5 py-3.5">
      <span className="text-brand-gold">{icon}</span>
      <span className="font-display text-sm font-bold sm:text-base">{label}</span>
    </div>
  );
}

function JourneyArrow() {
  return (
    <>
      <ArrowDown className="text-brand-gold/40 sm:hidden" size={17} />
      <ArrowRight className="hidden text-brand-gold/40 sm:block" size={17} />
    </>
  );
}

function Title({ eyebrow, title, copy }: { eyebrow: string; title: string; copy: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-bold uppercase tracking-[.24em] text-brand-gold">{eyebrow}</p>
      <h2 className="mt-4 font-display text-4xl font-bold sm:text-5xl">{title}</h2>
      <p className="mt-4 leading-7 text-white/45">{copy}</p>
    </div>
  );
}
