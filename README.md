# ZodiaPet

AI-personalized cosmic pet MVP built with Next.js 14, TypeScript, Tailwind CSS and Framer Motion.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## AI Memory

1. Copy `.env.example` to `.env.local` and add a Hugging Face token with Inference Providers permission.
2. Run `supabase/schema.sql` when using Supabase.
3. Create a private Supabase Storage bucket named `memory-inputs` and a public bucket named `memory-results`.
4. Restart the development server after changing environment variables.

Without Supabase, development automatically uses `.data/ai-memories.json` and `public/memory-assets`. Stripe and subscriptions are intentionally not part of this version.
