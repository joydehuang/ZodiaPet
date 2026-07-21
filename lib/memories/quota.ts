import { promises as fs } from "fs";
import path from "path";
import { freeUnlockModeEnabled } from "@/lib/memories/access";
import { supabaseProjectUrl, supabaseRestUrl } from "@/lib/supabase/url";

type QuotaClaim = {
  memoryId: string;
  slot: number;
  claimedAt: string;
};

export type MemoryQuotaStatus = {
  enabled: boolean;
  limit: number;
  claimed: number;
  remaining: number;
};

export type MemoryQuotaReservation = MemoryQuotaStatus & {
  allowed: boolean;
  slot: number | null;
};

const quotaFile = path.join(process.cwd(), ".data", "memory-generation-quota.json");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const globalQuota = globalThis as typeof globalThis & {
  __zodiapetQuotaQueue?: Promise<void>;
};

export function memoryGenerationLimit() {
  const configured = Number.parseInt(
    process.env.FREE_MEMORY_GENERATION_LIMIT || "100",
    10,
  );
  return Number.isFinite(configured) && configured > 0 ? configured : 100;
}

function quotaEnabled() {
  return freeUnlockModeEnabled();
}

async function withLocalQuotaLock<T>(operation: () => Promise<T>) {
  const previous = globalQuota.__zodiapetQuotaQueue || Promise.resolve();
  let release: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalQuota.__zodiapetQuotaQueue = previous.then(() => gate);
  await previous;
  try {
    return await operation();
  } finally {
    release?.();
  }
}

async function localClaims() {
  try {
    return JSON.parse(await fs.readFile(quotaFile, "utf8")) as QuotaClaim[];
  } catch {
    return [];
  }
}

async function saveLocalClaims(claims: QuotaClaim[]) {
  await fs.mkdir(path.dirname(quotaFile), { recursive: true });
  await fs.writeFile(quotaFile, JSON.stringify(claims, null, 2));
}

function statusFromCount(claimed: number): MemoryQuotaStatus {
  const limit = memoryGenerationLimit();
  return {
    enabled: quotaEnabled(),
    limit,
    claimed,
    remaining: Math.max(0, limit - claimed),
  };
}

async function supabaseStatus() {
  if (!supabaseProjectUrl || !serviceKey) return null;
  const response = await fetch(
    supabaseRestUrl(`memory_generation_slots?select=id&limit=${memoryGenerationLimit()}`),
    {
      headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey },
      cache: "no-store",
    },
  );
  if (!response.ok) {
    throw new Error("Apply the AI memory quota migration in Supabase before launching.");
  }
  const rows = (await response.json()) as Array<{ id: string }>;
  return statusFromCount(rows.length);
}

export async function getMemoryQuotaStatus(): Promise<MemoryQuotaStatus> {
  if (!quotaEnabled()) return statusFromCount(0);
  const remote = await supabaseStatus();
  if (remote) return remote;
  return statusFromCount((await localClaims()).length);
}

export async function reserveMemoryGenerationSlot(
  memoryId: string,
): Promise<MemoryQuotaReservation> {
  const limit = memoryGenerationLimit();
  if (!quotaEnabled()) {
    return { ...statusFromCount(0), allowed: true, slot: null };
  }

  if (supabaseProjectUrl && serviceKey) {
    const response = await fetch(
      supabaseRestUrl("rpc/claim_memory_generation_slot"),
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_memory_id: memoryId, p_limit: limit }),
      },
    );
    if (!response.ok) {
      throw new Error("Apply the AI memory quota migration in Supabase before launching.");
    }
    const slot = (await response.json()) as number | null;
    const status = await getMemoryQuotaStatus();
    return { ...status, allowed: slot !== null, slot };
  }

  return withLocalQuotaLock(async () => {
    const claims = await localClaims();
    const existing = claims.find((claim) => claim.memoryId === memoryId);
    if (existing) {
      return {
        ...statusFromCount(claims.length),
        allowed: true,
        slot: existing.slot,
      };
    }
    if (claims.length >= limit) {
      return { ...statusFromCount(claims.length), allowed: false, slot: null };
    }
    const claim: QuotaClaim = {
      memoryId,
      slot: claims.length + 1,
      claimedAt: new Date().toISOString(),
    };
    const nextClaims = [...claims, claim];
    await saveLocalClaims(nextClaims);
    return {
      ...statusFromCount(nextClaims.length),
      allowed: true,
      slot: claim.slot,
    };
  });
}
