import sharp from "sharp";
import {
  DEFAULT_IMAGE_FORMAT,
  getImageFormat,
  ImageFormat,
} from "@/lib/image/image-formats";

function watermarkSvg(width: number, height: number) {
  const fontSize = Math.max(18, Math.round(width * 0.032));
  const paddingX = Math.round(fontSize * 0.85);
  const paddingY = Math.round(fontSize * 0.55);
  const label = "ZodiaPet Preview";
  const estimatedTextWidth = Math.round(label.length * fontSize * 0.58);
  const boxWidth = estimatedTextWidth + paddingX * 2;
  const boxHeight = fontSize + paddingY * 2;
  const x = Math.max(18, width - boxWidth - Math.round(width * 0.035));
  const y = Math.max(18, height - boxHeight - Math.round(height * 0.035));

  return Buffer.from(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect x="${x}" y="${y}" width="${boxWidth}" height="${boxHeight}" rx="${Math.round(boxHeight / 2)}" fill="#080b20" fill-opacity="0.55" stroke="#FFD76A" stroke-opacity="0.42" />
      <text x="${x + paddingX}" y="${y + paddingY + fontSize * 0.78}" font-family="Arial, sans-serif" font-size="${fontSize}" font-weight="700" fill="#FFF4C7" fill-opacity="0.78">${label}</text>
    </svg>
  `);
}

function assertImage(original: Blob) {
  if (!original.type.startsWith("image/") || original.size === 0) {
    throw new Error("The generated HD memory is not a valid image.");
  }
}

/**
 * Fits the complete generated image inside the requested social canvas.
 * A darkened, blurred cover layer fills any ratio mismatch, while the sharp
 * foreground uses `contain`, so neither the person's face nor Aria is cropped.
 */
async function fitWithoutCropping(
  source: Buffer,
  width: number,
  height: number,
) {
  const background = await sharp(source)
    .rotate()
    .resize(width, height, { fit: "cover", position: "attention" })
    .blur(30)
    .modulate({ brightness: 0.62, saturation: 0.82 })
    .jpeg({ quality: 86 })
    .toBuffer();

  const foreground = await sharp(source)
    .rotate()
    .resize(width, height, {
      fit: "contain",
      background: { r: 11, g: 16, b: 38, alpha: 0 },
    })
    .png()
    .toBuffer();

  return sharp(background)
    .composite([{ input: foreground, gravity: "center" }])
    .jpeg({ quality: 94, chromaSubsampling: "4:4:4" })
    .toBuffer();
}

export async function createSocialMemoryImage(
  original: Blob,
  format: ImageFormat = DEFAULT_IMAGE_FORMAT,
) {
  assertImage(original);
  const { width, height } = getImageFormat(format);
  const source = Buffer.from(await original.arrayBuffer());
  const formatted = await fitWithoutCropping(source, width, height);
  return new Blob([new Uint8Array(formatted)], { type: "image/jpeg" });
}

export async function createMemoryPreview(
  original: Blob,
  format: ImageFormat = DEFAULT_IMAGE_FORMAT,
) {
  assertImage(original);
  const { width, height } = getImageFormat(format);
  const source = Buffer.from(await original.arrayBuffer());
  const fitted = await fitWithoutCropping(source, width, height);
  const blurred = await sharp(fitted)
    .blur(1.05)
    .webp({ quality: 76 })
    .toBuffer();

  const preview = await sharp(blurred)
    .composite([
      {
        input: watermarkSvg(width, height),
        top: 0,
        left: 0,
      },
    ])
    .webp({ quality: 76 })
    .toBuffer();

  return new Blob([new Uint8Array(preview)], { type: "image/webp" });
}
