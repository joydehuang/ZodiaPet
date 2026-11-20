import sharp from "sharp";
import { tensor3d } from "@tensorflow/tfjs-core";
import { petFromDetections, portraitDetector, portraitPhotoRejected, type PortraitPet } from "./portrait-pet-detector";

export class PortraitPhotoError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

let checking = false;

export async function screenPortraitPhoto(photo: Blob): Promise<PortraitPet> {
  const unavailable = () => new PortraitPhotoError("We couldn't check this photo right now. Please try again shortly.", 503);
  if (checking) throw unavailable();
  checking = true;
  let pet: PortraitPet | null;
  try {
    const { data, info } = await sharp(await photo.arrayBuffer(), { limitInputPixels: 25_000_000 })
      .resize({ width: 768, height: 768, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" }).toColourspace("srgb").removeAlpha().raw()
      .toBuffer({ resolveWithObject: true });
    const input = tensor3d(new Int32Array(data), [info.height, info.width, 3], "int32");
    try {
      const detector = await portraitDetector();
      pet = petFromDetections(await detector.detect(input, 30, 0.25), info.width, info.height);
    } finally {
      input.dispose();
    }
  } catch {
    throw unavailable();
  } finally {
    checking = false;
  }

  if (!pet) throw new PortraitPhotoError(portraitPhotoRejected, 422);
  return pet;
}
