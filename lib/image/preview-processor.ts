import sharp from "sharp";
import {
  DEFAULT_IMAGE_FORMAT,
  getImageFormat,
  ImageFormat,
} from "@/lib/image/image-formats";

function watermarkTileSvg(width: number, height: number) {
  const glyphs: Record<string, string[]> = {
    Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    ".": ["0", "0", "0", "0", "0", "1", "1"],
  };
  const label = "ZODIAPET.COM";
  const scale = Math.max(3, Math.round(width * 0.003));
  const tileWidth = Math.max(320, Math.round(width * 0.3));
  const tileHeight = Math.max(110, Math.round(height * 0.16));
  const labelWidth = label.split("").reduce((total, character) => {
    const glyph = glyphs[character];
    return total + (Math.max(...glyph.map((row) => row.length)) + 1) * scale;
  }, 0);

  let cursor = Math.max(10, Math.round((tileWidth - labelWidth) / 2));
  const y = Math.max(10, Math.round((tileHeight - 7 * scale) / 2));
  const blocks: string[] = [];
  label.split("").forEach((character) => {
    const glyph = glyphs[character];
    const glyphWidth = Math.max(...glyph.map((row) => row.length));
    glyph.forEach((row, rowIndex) => {
      row.split("").forEach((pixel, columnIndex) => {
        if (pixel === "1") {
          blocks.push(
            `<rect x="${cursor + columnIndex * scale}" y="${y + rowIndex * scale}" width="${scale}" height="${scale}" />`,
          );
        }
      });
    });
    cursor += (glyphWidth + 1) * scale;
  });

  return Buffer.from(`
    <svg width="${tileWidth}" height="${tileHeight}" xmlns="http://www.w3.org/2000/svg">
      <g fill="#ffffff" fill-opacity="0.24" transform="rotate(-28 ${tileWidth / 2} ${tileHeight / 2})">
        ${blocks.join("")}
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
        input: watermarkTileSvg(width, height),
        tile: true,
      },
    ])
    .webp({ quality: 90, effort: 5 })
    .toBuffer();

  return new Blob([new Uint8Array(preview)], { type: "image/webp" });
}
