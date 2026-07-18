import { Sparkles } from "lucide-react";

export default function DiscoverLoading() {
  return (
    <main className="fantasy-world grid min-h-screen place-items-center text-center">
      <div>
        <Sparkles className="mx-auto animate-pulse text-brand-gold" />
        <p className="mt-4 text-sm text-white/50">Opening the star circle...</p>
      </div>
    </main>
  );
}
