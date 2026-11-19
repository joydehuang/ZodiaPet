import sharp from "sharp";
import { PORTRAIT_PRODUCTS } from "../portrait-products";

export async function createPortraitPrint(source: Buffer) {
  const { width, height, dpi } = PORTRAIT_PRODUCTS.print.print;

  return sharp(source)
    .rotate()
    .resize({
      width,
      height,
      fit: "contain",
      background: "#ffffff",
    })
    .flatten({ background: "#ffffff" })
    .withMetadata({ density: dpi, orientation: 1 })
    .jpeg({ quality: 95, chromaSubsampling: "4:4:4" })
    .toBuffer();
}
