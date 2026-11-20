import type { PortraitProduct } from "@/lib/portrait-products";

export const PORTRAIT_TEST_CREEM_URL = "https://test-api.creem.io";
export const PORTRAIT_LIVE_CREEM_URL = "https://api.creem.io";

export function portraitLivePayments() {
  if (process.env.PORTRAIT_LIVE_CHECKOUT !== "true" || process.env.PORTRAIT_PREVIEW_ENABLED !== "true") return null;
  const apiKey = process.env.CREEM_API_KEY?.trim();
  const webhookSecret = process.env.CREEM_WEBHOOK_SECRET?.trim();
  const hd = process.env.CREEM_PORTRAIT_CREDITS_HD_LIVE_PRODUCT_ID?.trim();
  const print = process.env.CREEM_PORTRAIT_CREDITS_PRINT_LIVE_PRODUCT_ID?.trim();
  if (!apiKey?.startsWith("creem_") || apiKey.startsWith("creem_test_") || !webhookSecret ||
      !hd || !print || hd === print || ![hd, print].every((id) => /^prod_[a-zA-Z0-9]+$/.test(id)) ||
      [hd, print].some((id) => Object.values(sandboxCreditPacks).includes(id))) return null;
  return { apiKey, webhookSecret, productIds: { hd, print } };
}

const sandboxCreditPacks: Record<PortraitProduct, string> = {
  hd: "prod_1hGvXAz8XRC7XE1WHw8Gqk",
  print: "prod_3cbFyj3hGsklitidTqqUT6",
};

export function portraitTestCreditPacks() {
  const payments = portraitTestPayments();
  if (!payments) return null;
  const ids: Record<PortraitProduct, string> = {
    hd: process.env.CREEM_PORTRAIT_CREDITS_HD_TEST_PRODUCT_ID?.trim() || sandboxCreditPacks.hd,
    print: process.env.CREEM_PORTRAIT_CREDITS_PRINT_TEST_PRODUCT_ID?.trim() || sandboxCreditPacks.print,
  };
  const legacyIds = Object.values(payments.productIds);
  if (ids.hd === ids.print || Object.values(ids).some((id) => !/^prod_[a-zA-Z0-9]+$/.test(id) || legacyIds.includes(id))) return null;
  return ids;
}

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
