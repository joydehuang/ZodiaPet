"use client";

import Image from "next/image";
import { ImagePlus, Sparkles } from "lucide-react";

const MAX_PHOTO_SIZE = 10 * 1024 * 1024;
const MAX_PREPARED_PHOTO_SIZE = 2.5 * 1024 * 1024;
const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

async function preparePhoto(source: File) {
  const bitmap = await createImageBitmap(source);
  try {
    const maxEdge = 1800;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    for (const quality of [0.86, 0.76, 0.66]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (blob && blob.size <= MAX_PREPARED_PHOTO_SIZE) {
        return new File(
          [blob],
          source.name.replace(/\.(jpe?g|png|webp)$/i, "") + ".jpg",
          { type: "image/jpeg" },
        );
      }
    }
    throw new Error("prepared photo is too large");
  } finally {
    bitmap.close();
  }
}

export function PhotoUploader({
  file,
  previewUrl,
  companionName,
  onChange,
  onError,
}: {
  file: File | null;
  previewUrl: string;
  companionName: string;
  onChange: (file: File) => void;
  onError: (message: string) => void;
}) {
  async function select(next?: File) {
    if (!next) return;
    if (!ACCEPTED_PHOTO_TYPES.includes(next.type) || next.size > MAX_PHOTO_SIZE) {
      onError("Choose a JPG, PNG or WebP under 10 MB.");
      return;
    }
    try {
      next = await preparePhoto(next);
      onError("");
      onChange(next);
    } catch {
      onError("This photo could not be prepared. Choose a smaller JPG, PNG or WebP.");
    }
  }

  return (
    <label className="group relative grid min-h-72 cursor-pointer place-items-center overflow-hidden rounded-[2rem] border border-dashed border-brand-gold/25 bg-brand-purple/[.07] text-center transition hover:border-brand-gold/45 hover:bg-brand-purple/[.12]">
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => void select(event.target.files?.[0])}
      />
      {previewUrl ? (
        <>
          <Image
            src={previewUrl}
            alt="Your selected portrait"
            fill
            unoptimized
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-cosmic/90 via-transparent to-transparent" />
          <span className="absolute bottom-5 rounded-full border border-white/15 bg-brand-cosmic/75 px-4 py-2 text-xs font-bold backdrop-blur-lg">
            {file?.name} · Choose another photo
          </span>
        </>
      ) : (
        <div className="relative px-6">
          <div className="mx-auto grid size-16 place-items-center rounded-full border border-brand-gold/20 bg-brand-gold/[.08] text-brand-gold shadow-[0_0_45px_rgba(255,215,106,.12)]">
            <ImagePlus size={26} />
          </div>
          <strong className="mt-5 block font-display text-xl">
            Bring Yourself Into The Story
          </strong>
          <p className="mt-2 text-sm text-white/45">
            Upload your photo and let {companionName} join your adventure.
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-brand-gold/60">
            <Sparkles size={12} /> JPG, PNG or WebP · Max 10 MB
          </p>
        </div>
      )}
    </label>
  );
}
