"use client";

import { ChineseZodiac } from "@/lib/zodiac";

const order: ChineseZodiac[] = [
  "Rat",
  "Ox",
  "Tiger",
  "Rabbit",
  "Dragon",
  "Snake",
  "Horse",
  "Goat",
  "Monkey",
  "Rooster",
  "Dog",
  "Pig",
];

function canvasBlob(canvas: HTMLCanvasElement, type = "image/png") {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not create image."))),
      type,
      0.94,
    );
  });
}

function loadImage(source: Blob | string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const objectUrl = source instanceof Blob ? URL.createObjectURL(source) : undefined;
    image.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve(image);
    };
    image.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not load reference image."));
    };
    image.src = objectUrl || (source as string);
  });
}

function drawCover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.naturalWidth - sourceWidth) / 2;
  const sourceY = (image.naturalHeight - sourceHeight) / 2;
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    x,
    y,
    width,
    height,
  );
}

export async function createPetReferenceImage(animal: ChineseZodiac) {
  const image = await loadImage("/cosmic-pets-atlas.png");
  const index = order.indexOf(animal);
  if (index < 0) throw new Error("Unknown pet reference.");
  const columns = 4;
  const rows = 3;
  const sourceWidth = image.naturalWidth / columns;
  const sourceHeight = image.naturalHeight / rows;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 768;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable.");
  context.drawImage(
    image,
    (index % columns) * sourceWidth,
    Math.floor(index / columns) * sourceHeight,
    sourceWidth,
    sourceHeight,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvasBlob(canvas);
}

export async function createCompanionReferenceImage(companion: {
  image: string;
  imagePosition?: string;
  imageFilter?: string;
}) {
  if (!companion.image.includes("cosmic-pets-atlas")) {
    const response = await fetch(companion.image, { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load companion reference image.");
    const blob = await response.blob();
    if (!blob.type.startsWith("image/") || blob.size === 0) {
      throw new Error("Companion reference image is invalid.");
    }
    return blob;
  }

  const image = await loadImage(companion.image);
  const [horizontal = "0%", vertical = "0%"] = (
    companion.imagePosition || "0% 0%"
  ).split(" ");
  const column = Math.max(
    0,
    Math.min(3, Math.round(Number.parseFloat(horizontal) / (100 / 3))),
  );
  const row = Math.max(
    0,
    Math.min(2, Math.round(Number.parseFloat(vertical) / 50)),
  );
  const sourceWidth = image.naturalWidth / 4;
  const sourceHeight = image.naturalHeight / 3;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 768;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable.");
  context.filter = companion.imageFilter || "none";
  context.drawImage(
    image,
    column * sourceWidth,
    row * sourceHeight,
    sourceWidth,
    sourceHeight,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvasBlob(canvas);
}

export async function buildIdentityReferenceSheet(
  userPhoto: Blob,
  petReferenceUrl: string,
) {
  const [person, petResponse] = await Promise.all([
    loadImage(userPhoto),
    fetch(petReferenceUrl, { cache: "no-store" }),
  ]);
  if (!petResponse.ok) throw new Error("Could not load pet identity reference.");
  const pet = await loadImage(await petResponse.blob());
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable.");
  context.fillStyle = "#0B1026";
  context.fillRect(0, 0, canvas.width, canvas.height);
  drawCover(context, person, 0, 0, 1020, 1024);
  drawCover(context, pet, 1028, 0, 1020, 1024);
  context.fillStyle = "#FFD76A";
  context.fillRect(1020, 0, 8, 1024);
  return canvasBlob(canvas, "image/jpeg");
}
