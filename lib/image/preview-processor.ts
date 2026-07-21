import sharp from "sharp";
import {
  DEFAULT_IMAGE_FORMAT,
  getImageFormat,
  ImageFormat,
} from "@/lib/image/image-formats";

const WATERMARK_GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
};

function vectorWatermarkText(label: string, x: number, y: number, cell: number) {
  const shapes: string[] = [];
  let cursor = x;
  for (const character of label.split("")) {
    if (character === " ") {
      cursor += cell * 4;
      continue;
    }
    const glyph = WATERMARK_GLYPHS[character];
    if (!glyph) continue;
    glyph.forEach((row, rowIndex) => {
      row.split("").forEach((pixel, columnIndex) => {
        if (pixel === "1") {
          shapes.push(
            `<rect x="${cursor + columnIndex * cell}" y="${y + rowIndex * cell}" width="${cell}" height="${cell}" />`,
          );
        }
      });
    });
    cursor += cell * 6;
  }
  return { markup: shapes.join(""), width: cursor - x - cell };
}

function watermarkSvg(width: number, height: number) {
  const cell = Math.max(2, Math.round(width * 0.0037));
  const paddingX = cell * 5;
  const paddingY = cell * 4;
  const label = "ZODIAPET PREVIEW";
  const measured = vectorWatermarkText(label, 0, 0, cell);
  const boxWidth = measured.width + paddingX * 2;
  const boxHeight = cell * 7 + paddingY * 2;
  const x = Math.max(18, width - boxWidth - Math.round(width * 0.035));
  const y = Math.max(18, height - boxHeight - Math.round(height * 0.035));
  const text = vectorWatermarkText(label, x + paddingX, y + paddingY, cell);

  return Buffer.from(`
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect x="${x}" y="${y}" width="${boxWidth}" height="${boxHeight}" rx="${Math.round(boxHeight / 2)}" fill="#080b20" fill-opacity="0.55" stroke="#FFD76A" stroke-opacity="0.42" />
      <g fill="#FFF4C7" fill-opacity="0.78">${text.markup}</g>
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
