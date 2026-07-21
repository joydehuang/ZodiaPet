import { Suspense } from "react";
import { MemoryGenerator } from "@/components/memory/MemoryGenerator";
import MemoryGeneratingClient from "./MemoryGeneratingClient";

export default function MemoryGeneratingPage() {
  return (
    <Suspense
      fallback={
        <main className="fantasy-world min-h-screen">
          <MemoryGenerator companionName="" />
        </main>
      }
    >
      <MemoryGeneratingClient />
    </Suspense>
  );
}
