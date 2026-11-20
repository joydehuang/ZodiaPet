import { load, type DetectedObject, type ObjectDetection } from "@tensorflow-models/coco-ssd";
import "@tensorflow/tfjs-backend-cpu";
import { ready } from "@tensorflow/tfjs-core";

export type PortraitPet = "cat" | "dog";

export const portraitPhotoRejected = "Please choose a clear photo with a cat or dog as the main subject and no people in the picture.";

let detector: Promise<ObjectDetection> | undefined;

export function portraitDetector(): Promise<ObjectDetection> {
  if (!detector) {
    detector = ready().then(() => load({ base: "lite_mobilenet_v2" })).catch((error) => {
      detector = undefined;
      throw error;
    });
  }
  return detector;
}

export function petFromDetections(detections: DetectedObject[], width: number, height: number): PortraitPet | null {
  if (detections.some(({ class: label, score }) => label === "person" && score >= 0.25)) return null;
  const pet = detections.filter(({ class: label, score, bbox }) =>
    (label === "cat" || label === "dog") && score >= 0.55 && bbox[2] * bbox[3] >= width * height * 0.08,
  ).sort((first, second) => second.score - first.score)[0];
  return pet?.class === "dog" || pet?.class === "cat" ? pet.class : null;
}
