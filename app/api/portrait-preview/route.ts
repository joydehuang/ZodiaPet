import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { portraitWatermark } from "@/lib/image/portrait-watermark";
import { ImageGenerationService, getImageProvider } from "@/lib/image-generation";
import { PORTRAIT_GROOMING_PROMPT, PORTRAIT_STYLES } from "@/lib/portrait-styles";
import { PORTRAIT_CREDIT_COST, portraitCreditsEnabled, PortraitCreditsError, requirePortraitCredits, withPortraitCredit } from "@/lib/portrait-credit-ledger";
import { ensurePortraitWallet, portraitCreditUser, PORTRAIT_SESSION_COOKIE } from "@/lib/portrait-credit-session";
import { PortraitPhotoError, screenPortraitPhoto } from "@/lib/image/screen-portrait-photo";
import { portraitPhotoCheckRequired, signPortraitPhoto, verifyPortraitPhoto } from "@/lib/image/portrait-photo-proof";

export const maxDuration = 90;
const maxBytes = 4 * 1024 * 1024;
const arkEndpoint = "https://ark.cn-beijing.volces.com/api/v3/images/generations";
const generation = new ImageGenerationService(() => getImageProvider("volcengine"));

export async function POST(request: NextRequest) {
  if (process.env.PORTRAIT_PREVIEW_ENABLED !== "true" ||
      (process.env.VOLCENGINE_IMAGE_API_URL && process.env.VOLCENGINE_IMAGE_API_URL !== arkEndpoint)) {
    return NextResponse.json({ error: "AI previews are not enabled in this environment." }, { status: 503 });
  }

  const length = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length < 1 || length > maxBytes) {
    return NextResponse.json({ error: "Choose a photo smaller than 4 MB." }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("photo");
  const checking = form?.get("action") === "check-photo";
  const style = PORTRAIT_STYLES.find((entry) => entry.id === form?.get("style"));
  if (!(file instanceof File) || !file.size || file.size >= maxBytes || (!checking && !style)) {
    return NextResponse.json({ error: "Choose a pet photo and portrait style." }, { status: 400 });
  }

  let photo: Blob;
  try {
    const source = sharp(await file.arrayBuffer(), { limitInputPixels: 25_000_000 });
    const metadata = await source.metadata();
    if (!["jpeg", "png", "webp"].includes(metadata.format || "")) throw new Error("Invalid format.");
    const clean = await source.rotate().resize({ width: 1440, height: 1440, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" }).jpeg({ quality: 88 }).toBuffer();
    photo = new Blob([new Uint8Array(clean)], { type: "image/jpeg" });
  } catch {
    return NextResponse.json({ error: "Choose a valid JPEG, PNG, or WebP photo." }, { status: 400 });
  }

  try {
    if (checking) {
      const pet = await screenPortraitPhoto(photo);
      return NextResponse.json({ pet, proof: await signPortraitPhoto(file, pet) }, { headers: { "Cache-Control": "private, no-store" } });
    }
    if (!style) return NextResponse.json({ error: "Choose a portrait style." }, { status: 400 });
    const requiresCheck = portraitPhotoCheckRequired();
    const pet = requiresCheck ? await verifyPortraitPhoto(file, form?.get("proof") ?? null) : null;
    if (requiresCheck && !pet) {
      return NextResponse.json({ error: "Select your photo again so we can check it before generating." }, { status: 422 });
    }
    const credits = portraitCreditsEnabled();
    const user = credits ? await portraitCreditUser(request.cookies.get(PORTRAIT_SESSION_COOKIE)?.value) : null;
    if (credits && !user) return NextResponse.json({ error: "Sign in by email to get three free preview credits." }, { status: 401 });
    const wallet = user ? await ensurePortraitWallet(user) : null;
    if (wallet) await requirePortraitCredits(wallet.accountId, PORTRAIT_CREDIT_COST.preview);
    const input = {
      user_image: photo,
      companion_reference_image: photo,
      source_image: photo,
      scene: style.id,
      format: "instagramPortrait" as const,
      external_id: randomUUID(),
      prompt: [
        "Make a fine-art portrait of the real pet in this photo. Preserve its recognizable face, coat markings, eye color, and species.",
        PORTRAIT_GROOMING_PROMPT,
        style.prompt,
        "One animal only. Center the pet’s eyes and face in the middle of the vertical composition. No text, frames, or artwork signatures.",
      ].join(" "),
    };
    const generate = async () => {
      const result = wallet ? await getImageProvider("volcengine").generate(input) : await generation.generate(input);
      return sharp(await result.generated_memory_image.arrayBuffer(), { limitInputPixels: 25_000_000 })
        .rotate().resize({ width: 640, height: 800, fit: "cover" })
        .composite([{ input: portraitWatermark() }]).jpeg({ quality: 85 }).toBuffer();
    };
    const image = wallet ? await withPortraitCredit({
      ...wallet, prompt: input.prompt, cost: PORTRAIT_CREDIT_COST.preview, reference: input.external_id, run: generate,
    }) : await generate();
    return new Response(new Uint8Array(image), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", ...(pet && { "X-Portrait-Pet": pet }) },
    });
  } catch (error) {
    if (error instanceof PortraitPhotoError || error instanceof PortraitCreditsError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Could not generate your portrait. Try another photo or try again shortly." }, { status: 502 });
  }
}
