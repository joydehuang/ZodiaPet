import type { PortraitProduct } from "@/lib/portrait-products";

export const PORTRAIT_TEST_CREEM_URL = "https://test-api.creem.io";

export function portraitTestPayments() {
  if (process.env.PORTRAIT_TEST_CHECKOUT !== "true") return null;

  const apiKey = process.env.CREEM_PORTRAIT_TEST_API_KEY?.trim();
  const webhookSecret = process.env.CREEM_PORTRAIT_TEST_WEBHOOK_SECRET?.trim();
  const productIds: Record<PortraitProduct, string | undefined> = {
    hd: process.env.CREEM_PORTRAIT_TEST_HD_PRODUCT_ID?.trim(),
    print: process.env.CREEM_PORTRAIT_TEST_PRINT_PRODUCT_ID?.trim(),
  };
  if (
    !apiKey?.startsWith("creem_test_") ||
    !webhookSecret ||
    webhookSecret === process.env.CREEM_WEBHOOK_SECRET?.trim() ||
    !productIds.hd?.startsWith("prod_") ||
    !productIds.print?.startsWith("prod_") ||
    productIds.hd === productIds.print
  ) return null;

  return { apiKey, webhookSecret, productIds };
}
