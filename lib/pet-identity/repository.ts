import { promises as fs } from "fs";
import path from "path";
import { PetDNA } from "./types";
import { supabaseProjectUrl, supabaseRestUrl } from "@/lib/supabase/url";

const dataFile = path.join(process.cwd(), ".data", "pet-identities.json");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function localRows(): Promise<PetDNA[]> {
  try {
    return JSON.parse(await fs.readFile(dataFile, "utf8"));
  } catch {
    return [];
  }
}

async function saveLocal(rows: PetDNA[]) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  await fs.writeFile(dataFile, JSON.stringify(rows, null, 2));
}

export async function findPetIdentity(petId: string) {
  if (supabaseProjectUrl && serviceKey) {
    const response = await fetch(
      supabaseRestUrl(`pet_identities?pet_id=eq.${encodeURIComponent(petId)}&select=*&limit=1`),
      {
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
        },
        cache: "no-store",
      },
    );
    const rows = await response.json();
    if (!response.ok) {
      throw new Error(rows.message || "Could not load pet identity.");
    }
    return rows[0] as PetDNA | undefined;
  }
  return (await localRows()).find((row) => row.pet_id === petId);
}

export async function createPetIdentity(identity: PetDNA) {
  if (supabaseProjectUrl && serviceKey) {
    const response = await fetch(supabaseRestUrl("pet_identities"), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(identity),
    });
    const rows = await response.json();
    if (!response.ok) {
      throw new Error(rows.message || "Could not persist pet identity.");
    }
    return rows[0] as PetDNA;
  }

  const rows = await localRows();
  const existing = rows.find((row) => row.pet_id === identity.pet_id);
  if (existing) return existing;
  rows.push(identity);
  await saveLocal(rows);
  return identity;
}

export async function updatePetIdentity(identity: PetDNA) {
  if (supabaseProjectUrl && serviceKey) {
    const response = await fetch(
      supabaseRestUrl(`pet_identities?pet_id=eq.${encodeURIComponent(identity.pet_id)}`),
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify(identity),
      },
    );
    const rows = await response.json();
    if (!response.ok) {
      throw new Error(rows.message || "Could not update pet identity.");
    }
    return rows[0] as PetDNA;
  }

  const rows = await localRows();
  const index = rows.findIndex((row) => row.pet_id === identity.pet_id);
  if (index < 0) {
    rows.push(identity);
  } else {
    rows[index] = identity;
  }
  await saveLocal(rows);
  return identity;
}
