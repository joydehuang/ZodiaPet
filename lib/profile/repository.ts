import { supabaseProjectUrl, supabaseRestUrl } from "@/lib/supabase/url";

const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function headers(prefer?: string) {
  if (!serviceKey) throw new Error("Supabase service role key is missing.");
  return {
    Authorization: `Bearer ${serviceKey}`,
    apikey: serviceKey,
    "Content-Type": "application/json",
    ...(prefer ? { Prefer: prefer } : {}),
  };
}

export function validAnonymousUserId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

export async function ensureAnonymousUser(userId: string) {
  if (!supabaseProjectUrl || !serviceKey) return;
  const response = await fetch(
    supabaseRestUrl("users?on_conflict=id"),
    {
      method: "POST",
      headers: headers("resolution=ignore-duplicates,return=minimal"),
      body: JSON.stringify({ id: userId }),
    },
  );
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || "Could not prepare your universe.");
  }
}
