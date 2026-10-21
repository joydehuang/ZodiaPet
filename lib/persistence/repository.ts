import { promises as fs } from "fs";
import path from "path";
import {
  CompanionOwnership,
  CompanionOwnershipInput,
  MvpUser,
} from "@/lib/persistence/types";
import { supabaseProjectUrl, supabaseRestUrl } from "@/lib/supabase/url";

const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const dataDirectory = path.join(process.cwd(), ".data");
const usersFile = path.join(dataDirectory, "users.json");
const companionsFile = path.join(dataDirectory, "companions.json");

export function usesSupabasePersistence() {
  return Boolean(supabaseProjectUrl && serviceRoleKey);
}

async function readLocalRows<T>(file: string): Promise<T[]> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T[];
  } catch {
    return [];
  }
}

async function writeLocalRows<T>(file: string, rows: T[]) {
  await fs.mkdir(dataDirectory, { recursive: true });
  await fs.writeFile(file, JSON.stringify(rows, null, 2));
}

function supabaseHeaders(prefer?: string) {
  if (!serviceRoleKey) throw new Error("Supabase service role key is missing.");
  return {
    Authorization: `Bearer ${serviceRoleKey}`,
    apikey: serviceRoleKey,
    "Content-Type": "application/json",
    ...(prefer ? { Prefer: prefer } : {}),
  };
}

async function readJson(response: Response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { message: text };
  }
}

function responseMessage(value: unknown, fallback: string) {
  if (value && typeof value === "object" && "message" in value) {
    const message = (value as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return fallback;
}

export async function findUserByEmail(emailInput: string): Promise<MvpUser | null> {
  const email = emailInput.trim().toLowerCase();
  if (!email) return null;
  if (usesSupabasePersistence()) {
    const query = supabaseRestUrl(
      `users?email=eq.${encodeURIComponent(email)}&select=id,email,created_at&limit=1`,
    );
    const lookup = await fetch(query, {
      headers: supabaseHeaders(),
      cache: "no-store",
    });
    const existing = await readJson(lookup);
    if (!lookup.ok) {
      throw new Error(responseMessage(existing, "Could not look up your companion keeper."));
    }
    if (Array.isArray(existing) && existing[0]) return existing[0] as MvpUser;
    return null;
  }

  const users = await readLocalRows<MvpUser>(usersFile);
  return users.find((user) => user.email === email) ?? null;
}

export async function findOrCreateUser(emailInput: string): Promise<MvpUser> {
  const email = emailInput.trim().toLowerCase();
  if (usesSupabasePersistence()) {
    const query = supabaseRestUrl(`users?email=eq.${encodeURIComponent(email)}&select=id,email,created_at&limit=1`);
    const lookup = await fetch(query, {
      headers: supabaseHeaders(),
      cache: "no-store",
    });
    const existing = await readJson(lookup);
    if (!lookup.ok) {
      throw new Error(responseMessage(existing, "Could not look up your companion keeper."));
    }
    if (Array.isArray(existing) && existing[0]) return existing[0] as MvpUser;

    const create = await fetch(supabaseRestUrl("users"), {
      method: "POST",
      headers: supabaseHeaders("return=representation"),
      body: JSON.stringify({ email }),
    });
    const created = await readJson(create);
    if (!create.ok || !Array.isArray(created) || !created[0]) {
      throw new Error(responseMessage(created, "Could not create your companion keeper."));
    }
    return created[0] as MvpUser;
  }

  const users = await readLocalRows<MvpUser>(usersFile);
  const existing = users.find((user) => user.email === email);
  if (existing) return existing;
  const user: MvpUser = {
    id: crypto.randomUUID(),
    email,
    created_at: new Date().toISOString(),
  };
  users.push(user);
  await writeLocalRows(usersFile, users);
  return user;
}

export async function saveCompanionOwnership(
  userId: string,
  input: CompanionOwnershipInput,
): Promise<CompanionOwnership> {
  const row: CompanionOwnership = {
    ...input,
    user_id: userId,
    created_at: new Date().toISOString(),
  };

  if (usesSupabasePersistence()) {
    const response = await fetch(supabaseRestUrl("companions"), {
      method: "POST",
      headers: supabaseHeaders("return=representation,resolution=merge-duplicates"),
      body: JSON.stringify(row),
    });
    const result = await readJson(response);
    if (!response.ok || !Array.isArray(result) || !result[0]) {
      throw new Error(responseMessage(result, "Could not bind Aria to your email."));
    }
    return result[0] as CompanionOwnership;
  }

  const companions = await readLocalRows<CompanionOwnership>(companionsFile);
  const index = companions.findIndex((companion) => companion.id === input.id);
  if (index >= 0) companions[index] = { ...companions[index], ...row };
  else companions.push(row);
  await writeLocalRows(companionsFile, companions);
  return index >= 0 ? companions[index] : row;
}

export async function getLatestCompanionForEmail(emailInput: string) {
  const email = emailInput.trim().toLowerCase();
  if (usesSupabasePersistence()) {
    const userResponse = await fetch(
      supabaseRestUrl(`users?email=eq.${encodeURIComponent(email)}&select=id&limit=1`),
      { headers: supabaseHeaders(), cache: "no-store" },
    );
    const users = await readJson(userResponse);
    if (!userResponse.ok || !Array.isArray(users) || !users[0]) return null;
    const userId = (users[0] as { id: string }).id;
    const companionResponse = await fetch(
      supabaseRestUrl(`companions?user_id=eq.${encodeURIComponent(userId)}&select=*&order=created_at.desc&limit=1`),
      { headers: supabaseHeaders(), cache: "no-store" },
    );
    const companions = await readJson(companionResponse);
    if (!companionResponse.ok || !Array.isArray(companions)) return null;
    return (companions[0] as CompanionOwnership | undefined) ?? null;
  }

  const users = await readLocalRows<MvpUser>(usersFile);
  const user = users.find((row) => row.email === email);
  if (!user) return null;
  const companions = await readLocalRows<CompanionOwnership>(companionsFile);
  return (
    companions
      .filter((companion) => companion.user_id === user.id)
      .sort((left, right) => right.created_at.localeCompare(left.created_at))[0] ?? null
  );
}
