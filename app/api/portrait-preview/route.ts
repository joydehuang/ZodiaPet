import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { ImageGenerationService, getImageProvider } from "@/lib/image-generation";
import { PORTRAIT_GROOMING_PROMPT, PORTRAIT_STYLES } from "@/lib/portrait-styles";

export const maxDuration = 90;
const maxBytes = 4 * 1024 * 1024;
const arkEndpoint = "https://ark.cn-beijing.volces.com/api/v3/images/generations";
const generation = new ImageGenerationService(() => getImageProvider("volcengine"));

export async function POST(request: Request) {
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
  const style = PORTRAIT_STYLES.find((entry) => entry.id === form?.get("style"));
  if (!(file instanceof File) || !file.size || file.size >= maxBytes || !style) {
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
    const result = await generation.generate({
      user_image: photo,
      companion_reference_image: photo,
      source_image: photo,
      scene: style.id,
      format: "instagramPortrait",
      external_id: randomUUID(),
      prompt: [
        "Make a fine-art portrait of the real pet in this photo. Preserve its recognizable face, coat markings, eye color, and species.",
        PORTRAIT_GROOMING_PROMPT,
        style.prompt,
        "One animal only. Center the pet’s eyes and face in the middle of the vertical composition. No text, frames, or artwork signatures.",
      ].join(" "),
    });
    const overlay = Buffer.from(`<svg width="640" height="800" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(-20 320 400)" text-anchor="middle" font-family="sans-serif" font-weight="bold" paint-order="stroke" stroke="#352310" stroke-width="2" fill="#fff8e7"><text x="320" y="295" font-size="30" opacity=".50">ZODIAPET PREVIEW</text><text x="320" y="410" font-size="48" opacity=".78">ZODIAPET PREVIEW</text><text x="320" y="525" font-size="30" opacity=".50">ZODIAPET PREVIEW</text></g></svg>`);
    const image = await sharp(await result.generated_memory_image.arrayBuffer(), { limitInputPixels: 25_000_000 })
      .rotate().resize({ width: 640, height: 800, fit: "cover" })
      .composite([{ input: overlay }]).jpeg({ quality: 85 }).toBuffer();
    return new Response(new Uint8Array(image), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return NextResponse.json({ error: "Could not generate your portrait. Try another photo or try again shortly." }, { status: 502 });
  }
}
