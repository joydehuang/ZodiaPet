import { promises as fs } from "fs";
import path from "path";
import { AiMemory } from "./types";
import { supabaseProjectUrl, supabaseRestUrl } from "@/lib/supabase/url";

const dataFile = path.join(process.cwd(), ".data", "ai-memories.json");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function localRows(): Promise<AiMemory[]> {
  try {
    return JSON.parse(await fs.readFile(dataFile, "utf8")) as AiMemory[];
  } catch {
    return [];
  }
}

async function saveLocal(rows: AiMemory[]) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(rows, null, 2));
}

function headers(prefer?: string) {
  if (!key) throw new Error("Supabase service role key is missing.");
  return {
    Authorization: `Bearer ${key}`,
    apikey: key,
    "Content-Type": "application/json",
    ...(prefer ? { Prefer: prefer } : {}),
  };
}

async function responseRows(response: Response) {
  const body = await response.json();
  if (!response.ok) {
    const message =
      body && typeof body === "object" && "message" in body
        ? String((body as { message: unknown }).message)
        : "Memory persistence failed.";
    throw new Error(message);
  }
  return body as AiMemory[];
}

export async function createMemory(
  input: Omit<AiMemory, "id" | "created_at">,
) {
  if (supabaseProjectUrl && key) {
    const response = await fetch(supabaseRestUrl("ai_memories"), {
      method: "POST",
      headers: headers("return=representation"),
      body: JSON.stringify(input),
    });
    return (await responseRows(response))[0];
  }

  const memory: AiMemory = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  const rows = await localRows();
  rows.push(memory);
  await saveLocal(rows);
  return memory;
}

export async function transferCompanionMemoriesToOwner(
  userId: string,
  petId: string,
) {
  if (supabaseProjectUrl && key) {
    const response = await fetch(
      supabaseRestUrl(`ai_memories?pet_id=eq.${encodeURIComponent(petId)}`),
      {
        method: "PATCH",
        headers: headers("return=minimal"),
        body: JSON.stringify({ user_id: userId }),
      },
    );
    if (!response.ok) await responseRows(response);
    return;
  }

  const rows = await localRows();
  let changed = false;
  rows.forEach((memory, index) => {
    if (memory.pet_id === petId && memory.user_id !== userId) {
      rows[index] = { ...memory, user_id: userId };
      changed = true;
    }
  });
  if (changed) await saveLocal(rows);
}

export async function getMemory(id: string) {
  if (supabaseProjectUrl && key) {
    const response = await fetch(
      supabaseRestUrl(`ai_memories?id=eq.${encodeURIComponent(id)}&select=*&limit=1`),
      { headers: headers(), cache: "no-store" },
    );
    return (await responseRows(response))[0] as AiMemory | undefined;
  }
  return (await localRows()).find((row) => row.id === id);
}

export async function updateMemory(id: string, patch: Partial<AiMemory>) {
  if (supabaseProjectUrl && key) {
    const response = await fetch(
      supabaseRestUrl(`ai_memories?id=eq.${encodeURIComponent(id)}`),
      {
        method: "PATCH",
        headers: headers("return=representation"),
        body: JSON.stringify(patch),
      },
    );
    return (await responseRows(response))[0];
  }

  const rows = await localRows();
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0) throw new Error("Memory not found.");
  rows[index] = { ...rows[index], ...patch };
  await saveLocal(rows);
  return rows[index];
}

export async function claimMemoriesForOwner(
  userId: string,
  petIds: string[],
) {
  if (!petIds.length) return;
  if (supabaseProjectUrl && key) {
    const inFilter = petIds
      .map((id) => `"${id.replace(/"/g, "")}"`)
      .join(",");
    const response = await fetch(
      supabaseRestUrl(
        `ai_memories?user_id=is.null&pet_id=in.(${encodeURIComponent(inFilter)})`,
      ),
      {
        method: "PATCH",
        headers: headers("return=minimal"),
        body: JSON.stringify({ user_id: userId }),
      },
    );
    if (!response.ok) await responseRows(response);
    return;
  }

  const rows = await localRows();
  let changed = false;
  for (const row of rows) {
    if (!row.user_id && petIds.includes(row.pet_id)) {
      row.user_id = userId;
      changed = true;
    }
  }
  if (changed) await saveLocal(rows);
}

export async function listMemoriesForOwner(userId: string) {
  if (supabaseProjectUrl && key) {
    const response = await fetch(
      supabaseRestUrl(
        `ai_memories?user_id=eq.${encodeURIComponent(userId)}&select=*&order=created_at.desc`,
      ),
      { headers: headers(), cache: "no-store" },
    );
    return responseRows(response);
  }
  return (await localRows())
    .filter((row) => row.user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/**
 * Atomically changes created/failed -> generating in Supabase. Returning null
 * means another server instance has already claimed the generation.
 */
export async function claimMemoryGeneration(id: string) {
  if (supabaseProjectUrl && key) {
    const response = await fetch(
      supabaseRestUrl(`ai_memories?id=eq.${encodeURIComponent(id)}&status=in.(created,failed)`),
      {
        method: "PATCH",
        headers: headers("return=representation"),
        body: JSON.stringify({
          status: "generating",
          error_message: null,
        }),
      },
    );
    return (await responseRows(response))[0] as AiMemory | undefined;
  }

  const rows = await localRows();
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0) throw new Error("Memory not found.");
  if (rows[index].status !== "created" && rows[index].status !== "failed") {
    return undefined;
  }
  rows[index] = {
    ...rows[index],
    status: "generating",
    error_message: undefined,
  };
  await saveLocal(rows);
  return rows[index];
}
