import { Sparkles } from "lucide-react";

export default function MemoryCreateLoading() {
  return (
    <main className="fantasy-world grid min-h-screen place-items-center text-center">
      <div>
        <Sparkles className="mx-auto animate-pulse text-brand-gold" />
        <p className="mt-4 text-sm text-white/50">Opening the memory studio...</p>
      </div>
    </main>
  );
}
