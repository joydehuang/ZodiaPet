import { supabaseProjectUrl } from "@/lib/supabase/url";

const publicKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function magicLinkConfigured() {
  return Boolean(supabaseProjectUrl && publicKey);
}

export async function createCompanionMagicLink(
  email: string,
  redirectTo: string,
) {
  if (!supabaseProjectUrl || !serviceRoleKey) {
    throw new Error("Supabase admin auth is not configured.");
  }
  const response = await fetch(
    `${supabaseProjectUrl}/auth/v1/admin/generate_link`,
    {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: "magiclink",
        email,
        redirect_to: redirectTo,
        data: { source: "zodiapet-companion-save" },
      }),
      cache: "no-store",
    },
  );
  const payload = (await response.json().catch(() => null)) as
    | {
        action_link?: string;
        properties?: { action_link?: string };
        msg?: string;
        message?: string;
      }
    | null;
  if (!response.ok) {
    throw new Error(
      payload?.msg || payload?.message || "Could not create the return link.",
    );
  }
  const actionLink = payload?.action_link || payload?.properties?.action_link;
  if (!actionLink) throw new Error("Supabase returned an empty return link.");
  return actionLink;
}

export async function sendCompanionMagicLink(email: string, redirectTo: string) {
  if (!supabaseProjectUrl || !publicKey) return { sent: false as const };

  const endpoint = new URL(`${supabaseProjectUrl}/auth/v1/otp`);
  endpoint.searchParams.set("redirect_to", redirectTo);
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      apikey: publicKey,
      Authorization: `Bearer ${publicKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      create_user: true,
      data: { source: "zodiapet-companion-save" },
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    let message = "The magic link could not be sent. Please try again.";
    try {
      const payload = JSON.parse(text) as { msg?: string; message?: string };
      message = payload.msg || payload.message || message;
    } catch {
      // Keep a safe, readable message when an upstream proxy returns HTML.
    }
    throw new Error(message);
  }

  return { sent: true as const };
}

export async function getMagicLinkUser(accessToken: string) {
  if (!supabaseProjectUrl || !publicKey) return null;
  const response = await fetch(`${supabaseProjectUrl}/auth/v1/user`, {
    headers: {
      apikey: publicKey,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });
  if (!response.ok) return null;
  const user = (await response.json()) as { email?: string };
  return user.email ? { email: user.email } : null;
}
