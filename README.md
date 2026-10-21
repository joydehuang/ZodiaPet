# ZodiaPet

Guest-first AI companion MVP built with Next.js 14, TypeScript, Tailwind CSS,
Framer Motion, Supabase, and a modular image-generation provider layer.

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Copy `.env.example` to `.env.local` and configure one image provider. Local
development can fall back to `.data` and `public/memory-assets`; those folders
are ignored by Git and must not be used as production persistence.

## Production deployment (Vercel + Supabase)

### 1. Prepare Supabase

For a new Supabase project, run `supabase/schema.sql` in the SQL editor. It
creates the application tables, the 100-memory quota function, and these
Storage buckets:

- `pet-references` — private
- `memory-inputs` — private
- `memory-originals` — private
- `memory-previews` — public

For an existing project, apply the migration files in this order:

1. `supabase/companion-persistence-migration.sql`
2. `supabase/pet-identity-migration.sql`
3. `supabase/ai-memory-preview-migration.sql`
4. `supabase/ai-memory-social-format-migration.sql`
5. `supabase/ai-memory-monetization-migration.sql`
6. `supabase/ai-memory-quota-migration.sql`
7. `supabase/ai-memory-video-migration.sql`
8. `supabase/rls-hardening.sql` — enables row level security on `ai_memories`, `pet_identities`, `memory_feedback`, `memory_generation_slots`, and `pets`. No anon or authenticated policies are created, so the Data API cannot read or write those tables. This is already applied on the live project and is safe to re-run. New projects get the same locks from `schema.sql`.

### 2. Configure Vercel environment variables

Set these for Production and Preview as appropriate:

```env
NEXT_PUBLIC_SITE_URL=https://your-domain.com
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

IMAGE_GENERATION_PROVIDER=volcengine
VOLCENGINE_ARK_API_KEY=your-volcengine-ark-api-key
VOLCENGINE_IMAGE_MODEL=doubao-seedream-4-5-251128
VOLCENGINE_IMAGE_SIZE=1760x2200
VOLCENGINE_IMAGE_WATERMARK=false
VOLCENGINE_VIDEO_API_KEY=your-volcengine-video-api-key
VOLCENGINE_VIDEO_MODEL=doubao-seedance-1-5-pro-251215

FREE_UNLOCK_MODE=true
FREE_MEMORY_GENERATION_LIMIT=100
MEMORY_PAYMENTS_ENABLED=false
```

Keep `SUPABASE_SERVICE_ROLE_KEY` and all image-provider keys server-only. Never
prefix them with `NEXT_PUBLIC_`.

### 3. Validate before deployment

```bash
npm run check:deploy
npx tsc --noEmit --incremental false
npm run build
```

After deployment, request `/api/health`. A launch-ready deployment returns
HTTP 200 with `ready: true`; it never returns secret values.

The browser compresses the uploaded portrait before it reaches the API so the
request remains below Vercel's 4.5 MB Function payload limit. The server still
validates accepted image formats and size.

### 4. Launch settings

- Enable Vercel Fluid Compute so the AI generation route can use its configured
  `maxDuration = 300` seconds.
- Keep `FREE_UNLOCK_MODE=true` during the early-explorer launch.
- The first 100 unique Memory IDs receive generation slots. Retrying the same
  Memory ID does not consume another slot.
- Set the final custom domain in `NEXT_PUBLIC_SITE_URL`, then redeploy so social
  share metadata, magic-link redirects, `robots.txt`, and `sitemap.xml` use it.

## Creem payments

Create two one-time products in Creem matching the prices in `lib/memory.ts`,
then configure:

```env
CREEM_API_KEY=creem_test_your-api-key
CREEM_WEBHOOK_SECRET=your-webhook-secret
CREEM_TEST_MODE=true
CREEM_SOCIAL_SHARE_PRODUCT_ID=prod_your-social-share-product
CREEM_FOREVER_DOWNLOAD_PRODUCT_ID=prod_your-forever-download-product
CREEM_VIDEO_DOWNLOAD_PRODUCT_ID=prod_your-4-99-video-product
CREEM_VIDEO_SOCIAL_SHARE_PRODUCT_ID=prod_your-2-99-social-video-product
FREE_UNLOCK_MODE=false
MEMORY_PAYMENTS_ENABLED=true
```

Register `/api/webhooks/creem` as the webhook URL and subscribe to
`checkout.completed`. Test checkout and webhook delivery in Creem test mode
before setting `CREEM_TEST_MODE=false` with live keys and live product IDs.
