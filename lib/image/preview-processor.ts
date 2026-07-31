import sharp from "sharp";
import {
  DEFAULT_IMAGE_FORMAT,
  getImageFormat,
  ImageFormat,
} from "@/lib/image/image-formats";

function watermarkSvg(width: number, height: number) {
  const fontSize = Math.max(24, Math.round(width * 0.025));
  const horizontalGap = Math.round(width * 0.25);
  const verticalGap = Math.round(height * 0.15);
  const labels: string[] = [];

  for (let y = -height; y < height * 2; y += verticalGap) {
    for (let x = -width; x < width * 2; x += horizontalGap) {
      labels.push(
        `<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${fontSize}" font-weight="700" letter-spacing="2" fill="#ffffff" fill-opacity="0.24">zodiapet.com</text>`,
      );
    }
  }

  return Buffer.from(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(-28 ${width / 2} ${height / 2})">
        ${labels.join("")}
      </g>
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
  const preview = await sharp(fitted)
    .composite([
      {
        input: watermarkSvg(width, height),
        top: 0,
        left: 0,
      },
    ])
    .webp({ quality: 90, effort: 5 })
    .toBuffer();

  return new Blob([new Uint8Array(preview)], { type: "image/webp" });
}
