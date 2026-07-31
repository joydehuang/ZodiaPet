import { createHmac, timingSafeEqual } from "crypto";
import { MemoryProductId } from "@/lib/memory";

const PRODUCT_ENV: Record<MemoryProductId, string> = {
  socialShare: "CREEM_SOCIAL_SHARE_PRODUCT_ID",
  foreverDownload: "CREEM_FOREVER_DOWNLOAD_PRODUCT_ID",
  videoDownload: "CREEM_VIDEO_DOWNLOAD_PRODUCT_ID",
  videoSocialShare: "CREEM_VIDEO_SOCIAL_SHARE_PRODUCT_ID",
};

export function creemProductId(product: MemoryProductId) {
  return process.env[PRODUCT_ENV[product]]?.trim() || null;
}

export function isMemoryProduct(value: unknown): value is MemoryProductId {
  return (
    value === "socialShare" ||
    value === "foreverDownload" ||
    value === "videoDownload" ||
    value === "videoSocialShare"
  );
}

export function creemApiUrl() {
  return process.env.CREEM_TEST_MODE === "false"
    ? "https://api.creem.io"
    : "https://test-api.creem.io";
}

export function verifyCreemWebhook(
  rawBody: string,
  signature: string | null,
  secret: string,
) {
  if (!signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const receivedBuffer = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  return (
    receivedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(receivedBuffer, expectedBuffer)
  );
}
