import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { portraitCreditsEnabled } from "@/lib/portrait-credit-ledger";

export function portraitPhotoCheckRequired() {
  return portraitCreditsEnabled() || process.env.PORTRAIT_PREVIEW_ENABLED === "true";
}

type Pet = "dog" | "cat";
const lifetime = 24 * 60 * 60 * 1000;

async function signature(file: Blob, subject: string) {
  const key = process.env.PORTRAIT_PHOTO_CHECK_SECRET?.trim() || process.env.VOLCENGINE_ARK_API_KEY?.trim();
  if (!key) return null;
  const hash = createHash("sha256").update(new Uint8Array(await file.arrayBuffer())).digest("hex");
  return createHmac("sha256", key).update(`portrait-photo:v1:${subject}:${hash}`).digest("hex");
}

export async function signPortraitPhoto(file: Blob, pet: Pet) {
  const subject = `${pet}.${Date.now() + lifetime}`;
  const proof = await signature(file, subject);
  if (!proof) throw new Error("Photo check signing is unavailable.");
  return `${subject}.${proof}`;
}

export async function verifyPortraitPhoto(file: Blob, proof: FormDataEntryValue | null): Promise<Pet | null> {
  const match = typeof proof === "string" && /^(dog|cat)\.(\d{13})\.([a-f0-9]{64})$/.exec(proof);
  if (!match || Number(match[2]) <= Date.now()) return null;
  const expected = await signature(file, `${match[1]}.${match[2]}`);
  return expected && timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(match[3], "hex")) ? match[1] as Pet : null;
}
