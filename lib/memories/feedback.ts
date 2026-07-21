import { promises as fs } from "fs";
import path from "path";
import { supabaseProjectUrl, supabaseRestUrl } from "@/lib/supabase/url";

export const MEMORY_FEEDBACK_CHOICES = [
  "more_adventures",
  "new_companions",
  "pet_accessories",
  "ai_videos",
] as const;

export type MemoryFeedbackChoice = (typeof MEMORY_FEEDBACK_CHOICES)[number];

export function isMemoryFeedbackChoice(
  value: unknown,
): value is MemoryFeedbackChoice {
  return (
    typeof value === "string" &&
    MEMORY_FEEDBACK_CHOICES.includes(value as MemoryFeedbackChoice)
  );
}

type MemoryFeedback = {
  id: string;
  memory_id: string;
  choice: MemoryFeedbackChoice;
  created_at: string;
};

const dataFile = path.join(process.cwd(), ".data", "memory-feedback.json");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function saveLocally(feedback: MemoryFeedback) {
  let rows: MemoryFeedback[] = [];
  try {
    rows = JSON.parse(await fs.readFile(dataFile, "utf8")) as MemoryFeedback[];
  } catch {
    // The first response creates the local MVP feedback store.
  }
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify([...rows, feedback], null, 2));
}

export async function saveMemoryFeedback(
  memoryId: string,
  choice: MemoryFeedbackChoice,
) {
  const feedback: MemoryFeedback = {
    id: crypto.randomUUID(),
    memory_id: memoryId,
    choice,
    created_at: new Date().toISOString(),
  };

  if (supabaseProjectUrl && serviceKey) {
    try {
      const response = await fetch(supabaseRestUrl("memory_feedback"), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ memory_id: memoryId, choice }),
      });
      if (response.ok) return feedback;
    } catch {
      // Fall back to the local MVP store if Supabase is not migrated yet.
    }
  }

  await saveLocally(feedback);
  return feedback;
}
