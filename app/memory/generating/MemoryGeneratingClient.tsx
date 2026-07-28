"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { MagicButton } from "@/components/MagicButton";
import { MemoryGenerator } from "@/components/memory/MemoryGenerator";
import { AiMemory } from "@/lib/memories/types";

function failureMessage(value: unknown) {
  if (value && typeof value === "object" && "message" in value) {
    const message = (value as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  if (typeof value === "string") return value;
  return "The magical doorway paused. Please try again in a moment.";
}

function wait(milliseconds: number) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

class MemoryGenerationError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
  }
}

async function readApiResponse(response: Response) {
  const text = await response.text();
  try {
    return text ? (JSON.parse(text) as unknown) : {};
  } catch {
    console.error("ZodiaPet API returned a non-JSON response", {
      status: response.status,
      preview: text.slice(0, 240),
    });
    throw new Error(
      `The image studio could not start (HTTP ${response.status}). Restart the development server and check its terminal output.`,
    );
  }
}

export default function MemoryGeneratingClient() {
  const router = useRouter();
  const query = useSearchParams();
  const [attempt, setAttempt] = useState(0);
  const [companionName, setCompanionName] = useState("");
  const [error, setError] = useState("");
  const [retryable, setRetryable] = useState(true);
  const startedRun = useRef("");

  useEffect(() => {
    let active = true;
    const memoryId =
      query.get("id") || sessionStorage.getItem("zodiapet-current-memory-id");

    if (!memoryId) {
      router.replace("/memory/create");
      return () => {
        active = false;
      };
    }
    const resolvedMemoryId = memoryId;
    const runKey = `${resolvedMemoryId}:${attempt}`;
    if (startedRun.current === runKey) {
      return () => {
        active = false;
      };
    }
    startedRun.current = runKey;

    async function loadMemory() {
      const response = await fetch(
        `/api/memories?id=${encodeURIComponent(resolvedMemoryId)}`,
        { cache: "no-store" },
      );
      const value = await readApiResponse(response);
      if (!response.ok) {
        const error = value as { error?: unknown };
        throw new Error(failureMessage(error.error) || "Memory not found.");
      }
      const memory = value as AiMemory;
      if (active) setCompanionName(memory.pet_name);
      return memory;
    }

    function openResult() {
      router.replace(`/memory/result?id=${encodeURIComponent(resolvedMemoryId)}`);
    }

    async function waitForMemory() {
      while (active) {
        const memory = await loadMemory();
        if (memory.status === "completed") {
          openResult();
          return;
        }
        if (memory.status === "failed") {
          throw new Error(
            memory.error_message || "The memory spell needs another try.",
          );
        }
        await wait(2500);
      }
    }

    async function begin() {
      setError("");
      setRetryable(true);
      try {
        const memory = await loadMemory();
        if (memory.status === "completed") {
          openResult();
          return;
        }
        if (memory.status === "generating") {
          await waitForMemory();
          return;
        }

        const response = await fetch("/api/generate-memory", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ memoryId: resolvedMemoryId }),
        });
        const value = await readApiResponse(response);
        if (!response.ok) {
          const apiError = (value as { error?: unknown }).error;
          const canRetry = !(
            apiError &&
            typeof apiError === "object" &&
            "retryable" in apiError &&
            (apiError as { retryable?: unknown }).retryable === false
          );
          throw new MemoryGenerationError(failureMessage(apiError), canRetry);
        }
        if ((value as AiMemory).status === "completed") {
          openResult();
        } else {
          await waitForMemory();
        }
      } catch (reason) {
        if (active) {
          setRetryable(
            !(reason instanceof MemoryGenerationError) || reason.retryable,
          );
          setError(
            reason instanceof Error
              ? reason.message
              : "The magical doorway paused. Please try again.",
          );
        }
      }
    }

    void begin();
    return () => {
      active = false;
    };
  }, [attempt, query, router]);

  return (
    <main className="fantasy-world min-h-screen overflow-hidden">
      <nav className="relative z-20 mx-auto max-w-6xl px-5 py-5 sm:px-8">
        <Logo />
      </nav>
      {error ? (
        <section className="relative z-10 grid min-h-[620px] place-items-center px-5 text-center">
          <div className="max-w-lg rounded-[2.5rem] border border-white/10 bg-white/[.045] p-8 backdrop-blur-xl sm:p-10">
            <Sparkles className="mx-auto text-brand-gold" size={34} />
            <h1 className="mt-5 font-display text-3xl font-bold">
              The doorway needs another spark
            </h1>
            <p className="mt-4 leading-7 text-white/48">{error}</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              {retryable ? (
                <MagicButton onClick={() => setAttempt((value) => value + 1)}>
                  <RefreshCw size={17} /> Try the magic again
                </MagicButton>
              ) : null}
              <MagicButton href="/memory/create">Choose another moment</MagicButton>
            </div>
          </div>
        </section>
      ) : (
        <MemoryGenerator companionName={companionName} />
      )}
    </main>
  );
}
