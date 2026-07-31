import { createMemoryPreview } from "@/lib/image/preview-processor";
import { resolveImageFormat } from "@/lib/image/image-formats";
import { updateMemory } from "@/lib/memories/repository";
import {
  loadAsset,
  saveAsset,
  savePrivateAsset,
} from "@/lib/memories/storage";
import { AiMemory } from "@/lib/memories/types";

/**
 * Creates a derivative from an already-generated original. This function never
 * invokes an image model and can safely be retried without generation cost.
 */
export async function ensureMemoryPreview(memory: AiMemory, origin: string) {
  if (memory.preview_image_url?.includes(`${memory.id}-preview-v2.webp`)) {
    return memory;
  }

  let originalUrl = memory.hd_image_url;
  const legacyOriginalUrl = memory.result_image_url;
  if (!originalUrl && !legacyOriginalUrl) return memory;

  const original = await loadAsset(originalUrl || legacyOriginalUrl!, origin);
  if (!originalUrl) {
    const extension = original.type === "image/png" ? "png" : original.type === "image/webp" ? "webp" : "jpg";
    originalUrl = await savePrivateAsset(
      "memory-originals",
      original,
      `${memory.id}-original.${extension}`,
    );
  }
  const preview = await createMemoryPreview(
    original,
    resolveImageFormat(memory.format),
  );
  const previewUrl = await saveAsset(
    "memory-previews",
    preview,
    `${memory.id}-preview-v2.webp`,
  );

  return updateMemory(memory.id, {
    hd_image_url: originalUrl,
    preview_image_url: previewUrl,
    // Keep old clients on the safe derivative rather than the private original.
    result_image_url: previewUrl,
  });
}
