const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();

export const supabaseProjectUrl = (() => {
  if (!configuredUrl) return undefined;
  try {
    return new URL(configuredUrl).origin;
  } catch {
    return undefined;
  }
})();

export function supabaseRestUrl(path: string) {
  if (!supabaseProjectUrl) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not configured correctly.");
  }
  return `${supabaseProjectUrl}/rest/v1/${path.replace(/^\/+/, "")}`;
}
