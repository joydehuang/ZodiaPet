const required = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "IMAGE_GENERATION_PROVIDER",
  "VOLCENGINE_VIDEO_API_KEY",
  "VOLCENGINE_VIDEO_MODEL",
  "FREE_UNLOCK_MODE",
  "FREE_MEMORY_GENERATION_LIMIT",
];

const providerKeys = {
  volcengine: "VOLCENGINE_ARK_API_KEY",
  openai: "OPENAI_API_KEY",
  huggingface: "HF_TOKEN",
};

const missing = required.filter((name) => !process.env[name]?.trim());
const provider = process.env.IMAGE_GENERATION_PROVIDER;
const providerKey = providerKeys[provider];

if (!providerKey) {
  missing.push("IMAGE_GENERATION_PROVIDER(valid: volcengine, openai, huggingface)");
} else if (!process.env[providerKey]?.trim()) {
  missing.push(providerKey);
}

if (process.env.NEXT_PUBLIC_SITE_URL?.trim()) {
  try {
    const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL);
    if (siteUrl.protocol !== "https:") missing.push("NEXT_PUBLIC_SITE_URL(https required)");
  } catch {
    missing.push("NEXT_PUBLIC_SITE_URL(valid absolute URL)");
  }
}

const limit = Number.parseInt(process.env.FREE_MEMORY_GENERATION_LIMIT || "", 10);
if (!Number.isInteger(limit) || limit <= 0) {
  missing.push("FREE_MEMORY_GENERATION_LIMIT(positive integer)");
}

if (process.env.MEMORY_PAYMENTS_ENABLED === "true") {
  for (const name of [
    "CREEM_API_KEY",
    "CREEM_WEBHOOK_SECRET",
    "CREEM_TEST_MODE",
    "CREEM_FOREVER_DOWNLOAD_PRODUCT_ID",
    "CREEM_VIDEO_DOWNLOAD_PRODUCT_ID",
    "CREEM_VIDEO_SOCIAL_SHARE_PRODUCT_ID",
  ]) {
    if (!process.env[name]?.trim()) missing.push(name);
  }
}

if (missing.length) {
  console.error("ZodiaPet production configuration is incomplete:");
  for (const name of [...new Set(missing)]) console.error(`- ${name}`);
  process.exit(1);
}

console.log("ZodiaPet production environment check passed.");
console.log(`Image provider: ${provider}`);
console.log(`Free unlock mode: ${process.env.FREE_UNLOCK_MODE}`);
console.log(`Generation limit: ${limit}`);
