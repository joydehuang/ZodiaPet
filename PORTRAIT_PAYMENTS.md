# Pet portrait payments

The portrait catalog is separate from the existing Memory products. Adding
these settings does not enable portrait checkout or change existing orders.

| Production environment variable | Creem Product ID | One-time USD price |
| --- | --- | ---: |
| `CREEM_PORTRAIT_HD_PRODUCT_ID` | `prod_6x7EintVztYz4dzYsOAtTz` | $9.90 |
| `CREEM_PORTRAIT_PRINT_PRODUCT_ID` | `prod_1IHtTIyMFdbxBRZTHj4R9g` | $29.90 |

Portrait test payments always call the Creem test API. They do not use or
change `CREEM_TEST_MODE` or the legacy payment credentials. Use a separate
test API key and webhook secret:

| Test environment variable | Creem Product ID | One-time USD price |
| --- | --- | ---: |
| `CREEM_PORTRAIT_TEST_HD_PRODUCT_ID` | `prod_O3c9hhfSR2YEnMZrgF9Ya` | $9.90 |
| `CREEM_PORTRAIT_TEST_PRINT_PRODUCT_ID` | `prod_4cxcCq1k8vD9bcJpDlJa5O` | $29.90 |

## Test the complete purchase and download path

1. The existing Supabase project and Ark credentials can be reused. Apply
   `supabase/portrait-orders-migration.sql`. Ensure the private
   `memory-originals` storage bucket exists. Test orders are marked
   `creem_test_mode=true` in the separate `portrait_orders` table.
2. On a private preview deployment, configure its URL as
   `NEXT_PUBLIC_SITE_URL`, `CREEM_PORTRAIT_TEST_API_KEY` and
   `CREEM_PORTRAIT_TEST_WEBHOOK_SECRET`. Never reuse the live payment
   credentials. Set the two test product IDs above, `PORTRAIT_PREVIEW_ENABLED=true`, and
   `PORTRAIT_TEST_CHECKOUT=true`. Configure the Ark key and the existing
   prompt moderation settings. Do not enable public previews before adding
   abuse and spend controls. Reused production Ark credentials can incur real
   generation costs, and the shared Supabase stores the resulting test files.
3. Point the Creem test webhook at the reachable test site’s
   `/api/webhooks/creem` and enable `checkout.completed`. A localhost-only
   URL cannot receive Creem webhooks. Keep the site origin consistent between
   the homepage and checkout return so the order cookie and photo remain
   available in the same browser.
4. Generate the free watermarked preview, choose a test pack and pay in the
   sandbox. The return page polls for the signed payment confirmation, then
   submits the selected photo from the browser to Ark for three new portraits.
   Only the deliverables are saved to private storage. The Print Pack exposes
   three additional 8 × 10 inch print files. Use a non-sensitive test photo.
5. Check that a different browser cannot access the order, unpaid orders cannot
   download, and HD orders cannot download print files. Test both tiers.

The test flow does not collect real payments. For optional download emails,
apply `supabase/portrait-delivery-email-migration.sql`, set a random
`PORTRAIT_EMAIL_LINK_SECRET` (for example, generate it with
`openssl rand -hex 32`), and configure the existing `RESEND_API_KEY` and
`EMAIL_FROM`. Email links require an HTTPS `NEXT_PUBLIC_SITE_URL` and expire
ten days after payment. Vercel runs generation in the background once the job
has started; retain the same order link for retries if generation fails.

## Metered generation in Creem test mode

1. Apply `supabase/portrait-credits-migration.sql`. Test credits are enabled
   when previews and the complete portrait sandbox configuration are active.
   Set `PORTRAIT_CREDITS_ENABLED=false` to disable them explicitly.
2. The app defaults to the verified Creem sandbox AI generation credit packs in
   `.env.portrait-credits.example`: $9.90 for 15 credits
   (`prod_1hGvXAz8XRC7XE1WHw8Gqk`) and $29.90 for 45 credits
   (`prod_3cbFyj3hGsklitidTqqUT6`). Do not reuse the old checkout-only IDs.
3. Add `credits.granted` to the test webhook. It never grants credits. The UI
   reads the live balance directly from Creem.
4. Photo screening uses COCO-SSD in the browser and on the server, not a
   paid vision API. Both runtimes need access to the model weights. The server
   signs its approval for the exact file; failed or uncertain results block
   generation. Test clear cats and dogs, people, mixed photos, and small or
   partly obscured subjects before enabling the public flow.
5. Allow `/?portraitSignIn=1` for the site origin in Supabase Auth. A verified
   email gets three starter credits when its wallet is created. Resolve any
   existing Creem customer with a conflicting external ID before rollout.
6. Test one credit per preview, five per HD generation, and failure reversal.
   Print files come from HD images and incur no extra credits. Unconfirmed
   reversals are logged for reconciliation.

The Print Pack initially spends 15 of its 45 credits. The remaining credits
are visible and usable for previews. Standalone HD generation without
another checkout is not implemented.

For production create or configure two **live AI generation credit packs**
with the same 15/45 moderated credit amounts and USD prices. Set
`CREEM_PORTRAIT_CREDITS_HD_LIVE_PRODUCT_ID` and
`CREEM_PORTRAIT_CREDITS_PRINT_LIVE_PRODUCT_ID` to their IDs, with the existing
live `CREEM_API_KEY` and `CREEM_WEBHOOK_SECRET`. The live webhook must receive
`checkout.completed` at `/api/webhooks/creem` and use the live signing secret.
The two verified production IDs are the defaults for Vercel Production on
the ZodiaPet domain. Set `PORTRAIT_LIVE_CHECKOUT=false` and redeploy to stop
new live checkout sessions. Local and Preview deployments do not use the
live endpoint. Checkout verifies the product's credits before creating a session
and never falls back to sandbox when live mode is selected.

Before enabling live checkout, verify that each order delivers three distinct HD
portraits, that the Print Pack also delivers 2400 × 3000 px files at 300 DPI,
and that downloads require the matching verified payment. Check that existing
Memory orders still download normally.
