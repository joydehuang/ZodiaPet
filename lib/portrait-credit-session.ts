import { supabaseProjectUrl } from "@/lib/supabase/url";
import { createPortraitCustomer, createPortraitWallet, PortraitCreditsError } from "./portrait-credit-ledger";

export const PORTRAIT_SESSION_COOKIE = "portrait-credit-session";
const authKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function portraitCreditUser(token?: string) {
  if (!token || !authKey || !supabaseProjectUrl) return null;
  const response = await fetch(`${supabaseProjectUrl}/auth/v1/user`, {
    headers: { apikey: authKey, Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) return null;
  const user = await response.json() as { id?: string; email?: string; email_confirmed_at?: string };
  return user.id && user.email && user.email_confirmed_at ? { id: user.id, email: user.email } : null;
}

export async function sendPortraitSignIn(email: string) {
  if (!authKey || !supabaseProjectUrl) throw new PortraitCreditsError("Sign-in is unavailable.", 503);
  const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || "");
  const endpoint = new URL("/auth/v1/otp", supabaseProjectUrl);
  endpoint.searchParams.set("redirect_to", new URL("/?portraitSignIn=1", site).toString());
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { apikey: authKey, Authorization: `Bearer ${authKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, create_user: true }),
    cache: "no-store",
  });
  if (!response.ok) throw new PortraitCreditsError("Could not send the sign-in email. Try again shortly.", response.status === 429 ? 429 : 502);
}

export async function ensurePortraitWallet(user: { id: string; email: string }) {
  const customerId = await createPortraitCustomer(user.id, user.email);
  return { customerId, accountId: await createPortraitWallet(customerId), userId: user.id };
}
