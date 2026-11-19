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

The test flow does not email backup links and does not collect real payments.

Before enabling live checkout, verify that each order delivers three distinct HD
portraits, that the Print Pack also delivers 2400 × 3000 px files at 300 DPI,
and that downloads require the matching verified payment. Check that existing
Memory orders still download normally.
