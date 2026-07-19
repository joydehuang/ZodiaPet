"use client";

import Image from "next/image";
import { ImagePlus, Sparkles } from "lucide-react";

const MAX_PHOTO_SIZE = 10 * 1024 * 1024;
const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function PhotoUploader({
  file,
  previewUrl,
  onChange,
  onError,
}: {
  file: File | null;
  previewUrl: string;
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
      if (next.type === "image/webp") {
        const bitmap = await createImageBitmap(next);
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
        bitmap.close();
        const png = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (blob) =>
              blob ? resolve(blob) : reject(new Error("conversion failed")),
            "image/png",
          ),
        );
        if (png.size > MAX_PHOTO_SIZE) {
          onError(
            "The converted photo is larger than 10 MB. Choose a JPG or PNG.",
          );
          return;
        }
        next = new File([png], next.name.replace(/\.webp$/i, ".png"), {
          type: "image/png",
        });
      }
      onError("");
      onChange(next);
    } catch {
      onError("This WebP photo could not be prepared. Choose a JPG or PNG.");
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
          <strong className="mt-5 block font-display text-xl">Upload Your Photo</strong>
          <p className="mt-2 text-sm text-white/45">
            Your companion will join your adventure.
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-brand-gold/60">
            <Sparkles size={12} /> JPG, PNG or WebP · Max 10 MB
          </p>
        </div>
      )}
    </label>
  );
}
