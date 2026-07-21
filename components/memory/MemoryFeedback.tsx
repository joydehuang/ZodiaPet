"use client";

import { useState } from "react";
import { Check, MessageCircle } from "lucide-react";
import type { MemoryFeedbackChoice } from "@/lib/memories/feedback";
import { trackMemoryEvent } from "@/lib/analytics/memory-events";

const OPTIONS: Array<{ value: MemoryFeedbackChoice; label: string }> = [
  { value: "more_adventures", label: "More adventures" },
  { value: "new_companions", label: "New companions" },
  { value: "pet_accessories", label: "Pet accessories" },
  { value: "ai_videos", label: "AI videos" },
];

export function MemoryFeedback({ memoryId }: { memoryId: string }) {
  const [choice, setChoice] = useState<MemoryFeedbackChoice | null>(null);
  const [saving, setSaving] = useState(false);

  async function choose(nextChoice: MemoryFeedbackChoice) {
    if (saving || choice) return;
    setSaving(true);
    setChoice(nextChoice);
    trackMemoryEvent({
      event: "feedback_submitted",
      memoryId,
      feedback: nextChoice,
    });

    try {
      await fetch(`/api/memories/${encodeURIComponent(memoryId)}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ choice: nextChoice }),
      });
    } catch {
      // Feedback is optional and must never interrupt the unlocked memory.
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-8 border-t border-white/10 pt-7">
      <div className="flex items-center justify-center gap-2 text-sm font-bold text-white/70">
        {choice ? (
          <Check size={16} className="text-emerald-300" />
        ) : (
          <MessageCircle size={16} className="text-violet-200" />
        )}
        {choice ? "Thank you for shaping our universe ✨" : "What would you like to see next?"}
      </div>
      {!choice ? (
        <div className="mx-auto mt-4 flex max-w-2xl flex-wrap justify-center gap-2">
          {OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={saving}
              onClick={() => void choose(option.value)}
              className="rounded-full border border-white/10 bg-white/[.045] px-4 py-2 text-xs font-semibold text-white/60 transition hover:border-violet-300/30 hover:bg-violet-300/10 hover:text-white disabled:opacity-50"
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
      <p className="mt-3 text-[11px] text-white/25">Optional · your memory is already unlocked</p>
    </div>
  );
}
