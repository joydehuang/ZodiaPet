import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import MemoryResultClient from "./MemoryResultClient";

export default function MemoryResultPage() {
  return (
    <Suspense
      fallback={
        <main className="fantasy-world grid min-h-screen place-items-center">
          <div className="text-center">
            <Sparkles className="mx-auto animate-pulse text-brand-gold" />
            <p className="mt-4 text-white/45">Awakening your adventure...</p>
          </div>
        </main>
      }
    >
      <MemoryResultClient />
    </Suspense>
  );
}
