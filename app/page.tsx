import { ArrowRight, Camera, Heart, Sparkles, Star } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { FeatureCard } from "@/components/FeatureCard";
import { PetCard } from "@/components/PetCard";
import { MagicButton } from "@/components/MagicButton";
import { Logo } from "@/components/logo";
import { COMPANIONS } from "@/data/companions";

export default function Home() {
  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <Navbar />
      <Hero />

      <section className="relative mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Title
          eyebrow="A little cosmic magic"
          title="Your companion is three steps away"
          copy="A small birthday ritual reveals the friend already waiting in your stars."
        />
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          <FeatureCard
            index={0}
            icon={<Sparkles size={20} />}
            title="Share Your Birthday"
            description="Place your birth date inside the star circle so we can read your cosmic signature."
          />
          <FeatureCard
            index={1}
            icon={<Star size={20} />}
            title="Watch the Bond Form"
            description="A magical birth ritual combines your zodiac energy and birthday number."
          />
          <FeatureCard
            index={2}
            icon={<Heart size={20} />}
            title="Meet Your Companion"
            description="Receive one collectible companion whose identity remains yours."
          />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <Title
          eyebrow="The first constellation"
          title="Six companions are waiting"
          copy="Each carries a different kind of courage, kindness and magic."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COMPANIONS.map((companion, index) => (
            <PetCard key={companion.key} companion={companion} index={index} />
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="memory-panel relative grid items-center gap-12 overflow-hidden px-7 py-12 sm:px-12 lg:grid-cols-[1fr_.8fr] lg:px-16">
          <div>
            <div className="magic-pill"><Camera size={14} /> AI Memory</div>
            <h2 className="mt-6 font-display text-4xl font-bold sm:text-5xl">
              A future full of <span className="magic-text">shared adventures.</span>
            </h2>
            <p className="mt-5 max-w-lg leading-7 text-white/50">
              Turn your favorite moments into fantasy memories with the same companion by your side.
            </p>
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

      <section className="px-5 py-24 text-center">
        <Star className="mx-auto text-brand-gold" />
        <h2 className="mt-5 font-display text-4xl font-bold">Your companion is waiting.</h2>
        <p className="mt-3 text-white/45">The stars already know their name.</p>
        <MagicButton href="/discover" className="mt-8">
          Discover My Companion <ArrowRight size={18} />
        </MagicButton>
      </section>

      <footer className="border-t border-white/[.08] px-5 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-xs text-white/30 sm:flex-row">
          <Logo />
          <p>Made with stardust for magical bonds everywhere.</p>
          <p>© 2026 ZodiaPet</p>
        </div>
      </footer>
    </main>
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
