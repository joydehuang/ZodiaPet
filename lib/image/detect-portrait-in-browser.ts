import { petFromDetections, portraitDetector } from "./portrait-pet-detector";

export async function detectPortraitInBrowser(photo: File) {
  const url = URL.createObjectURL(photo);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 768 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return petFromDetections(await (await portraitDetector()).detect(canvas, 30, 0.25), canvas.width, canvas.height);
  } finally {
    URL.revokeObjectURL(url);
  }
}
