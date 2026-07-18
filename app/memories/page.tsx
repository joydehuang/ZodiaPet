import { Camera, Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { MagicButton } from "@/components/MagicButton";

export default function MemoriesPage() {
  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <Navbar />
      <section className="relative z-10 mx-auto grid min-h-[680px] max-w-4xl place-items-center px-5 py-20 text-center sm:px-8">
        <div>
          <div className="magic-pill"><Sparkles size={13} /> Your shared journey</div>
          <h1 className="mt-6 font-display text-4xl font-bold sm:text-6xl">
            My Magical <span className="magic-text">Memories</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-white/48">
            Every adventure you create with your companion will find a home here.
          </p>
          <div className="mx-auto mt-10 grid aspect-[4/3] max-w-lg place-items-center rounded-[2.5rem] border border-dashed border-brand-gold/20 bg-brand-gold/[.035]">
            <div>
              <Camera className="mx-auto text-brand-gold/50" size={42} />
              <p className="mt-4 font-display text-xl font-bold">Your story is just beginning</p>
              <p className="mt-2 text-sm text-white/35">Your future memory collection will appear here.</p>
            </div>
          </div>
          <MagicButton href="/memory/create" className="mt-8">
            Create My First Memory ✨
          </MagicButton>
        </div>
      </section>
    </main>
  );
}
