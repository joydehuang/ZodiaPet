import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const provider = process.env.IMAGE_GENERATION_PROVIDER || "volcengine";
  const providerKey =
    provider === "openai"
      ? process.env.OPENAI_API_KEY
      : provider === "huggingface"
        ? process.env.HF_TOKEN
        : process.env.VOLCENGINE_ARK_API_KEY;
  const checks = {
    siteUrl: Boolean(process.env.NEXT_PUBLIC_SITE_URL),
    supabase: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
        process.env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    imageProvider: Boolean(providerKey),
  };
  const ready = Object.values(checks).every(Boolean);

  return NextResponse.json(
    { ready, checks, provider },
    {
      status: ready ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
