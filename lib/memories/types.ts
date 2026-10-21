import { SceneType } from "@/lib/memory";
import type { MemoryMediaType, MemoryProductId } from "@/lib/memory";
import {
  DEFAULT_IMAGE_FORMAT,
  ImageFormat,
  resolveImageFormat,
} from "@/lib/image/image-formats";
import {
  freeUnlockModeEnabled,
  memoryPaymentsEnabled,
} from "@/lib/memories/access";

export type MemoryStatus = "created" | "generating" | "completed" | "failed";

export interface Memory {
  id: string;
  user_id: string | null;
  companion_id: string;
  original_photo: string;
  scene: SceneType;
  format: ImageFormat;
  preview_image: string | null;
  hd_image: string | null;
  status: MemoryStatus;
  created_at: string;
}

export interface AiMemory {
  id: string;
  user_id: string | null;
  pet_id: string;
  pet_name: string;
  /** Defaults to photo for records created before the media choice flow. */
  media_type?: MemoryMediaType;
  scene: SceneType;
  /** Optional for backwards compatibility with memories created before social formats. */
  format?: ImageFormat;
  user_photo_url: string;
  generation_source_url?: string | null;
  prompt: string;
  pet_snapshot: Record<string, unknown>;
  status: MemoryStatus;
  payment_status: "unpaid" | "paid";
  /** Early-explorer reward unlock. Kept separate from payment state. */
  free_unlocked_at?: string | null;
  unlock_method?: "early_reward" | null;
  /** Selected monetization experience; null until checkout begins. */
  purchase_option?: MemoryProductId | null;
  referral_context?: Record<string, string | null> | null;
  share_count?: number;
  last_shared_at?: string | null;
  /** Backwards-compatible public display URL. New records store the preview here. */
  result_image_url: string | null;
  preview_image_url?: string | null;
  /** Always private in storage and removed from unpaid API responses. */
  hd_image_url?: string | null;
  video_status?: "queued" | "running" | "succeeded" | "failed" | null;
  video_task_id?: string | null;
  video_url?: string | null;
  video_error_message?: string | null;
  /** Granted by a completed Creem video checkout. */
  video_unlocked_at?: string | null;
  error_message?: string;
  created_at: string;
}

export interface MemoryShareMetadata {
  imageUrl: string | null;
  format: ImageFormat;
  companion: string;
  zodiac: string | null;
  cosmicForm: string | null;
  /** Display-only element name, such as Fire. Not the private DNA snapshot. */
  starForm: string | null;
  createdAt: string;
}

/** Owner-only fields. Never included in a public or share response. */
type PrivateMemoryField =
  | "user_id"
  | "user_photo_url"
  | "generation_source_url"
  | "prompt"
  | "pet_snapshot"
  | "referral_context"
  | "video_task_id";

export type PublicAiMemory = Omit<AiMemory, PrivateMemoryField | "format"> & {
  format: ImageFormat;
  media_type: MemoryMediaType;
  hd_unlocked: boolean;
  video_unlocked: boolean;
  payments_enabled: boolean;
  free_unlock_mode: boolean;
  share_metadata: MemoryShareMetadata;
};

function identityMetadata(memory: AiMemory) {
  const metadata = memory.pet_snapshot?.metadata;
  return metadata && typeof metadata === "object"
    ? (metadata as Record<string, unknown>)
    : {};
}

export function toPublicAiMemory(memory: AiMemory): PublicAiMemory {
  const hdUnlocked =
    memory.payment_status === "paid" || Boolean(memory.free_unlocked_at);
  const videoUnlocked =
    Boolean(memory.video_unlocked_at) || !memoryPaymentsEnabled();
  const paymentsEnabled = memoryPaymentsEnabled();
  const freeUnlockMode = freeUnlockModeEnabled();
  const format = resolveImageFormat(memory.format);
  const preview = memory.preview_image_url || null;
  const hd = memory.hd_image_url || memory.result_image_url || null;
  const unlockedHdUrl =
    hdUnlocked && hd
      ? `/api/memories/${encodeURIComponent(memory.id)}/original`
      : null;
  const resultImageUrl = unlockedHdUrl || preview;
  const metadata = identityMetadata(memory);
  const zodiac =
    typeof metadata.zodiac === "string" ? metadata.zodiac : null;
  const cosmicForm =
    typeof metadata.form_name === "string"
      ? metadata.form_name
      : typeof metadata.star_form === "string"
        ? `${metadata.star_form} Form`
        : null;
  const starForm =
    typeof metadata.star_form === "string" ? metadata.star_form : null;
  const {
    user_id: _userId,
    user_photo_url: _userPhotoUrl,
    generation_source_url: _generationSourceUrl,
    prompt: _prompt,
    pet_snapshot: _petSnapshot,
    referral_context: _referralContext,
    video_task_id: _videoTaskId,
    ...shareSafe
  } = memory;
  return {
    ...shareSafe,
    format,
    media_type: memory.media_type === "video" ? "video" : "photo",
    preview_image_url: preview,
    hd_image_url: unlockedHdUrl,
    result_image_url: resultImageUrl,
    hd_unlocked: hdUnlocked,
    video_unlocked: videoUnlocked,
    video_url: videoUnlocked ? memory.video_url : null,
    payments_enabled: paymentsEnabled,
    free_unlock_mode: freeUnlockMode,
    share_metadata: {
      imageUrl: resultImageUrl,
      format,
      companion: memory.pet_name,
      zodiac,
      cosmicForm,
      starForm,
      createdAt: memory.created_at,
    },
  };
}

export function toMemory(memory: AiMemory): Memory {
  return {
    id: memory.id,
    user_id: memory.user_id,
    companion_id: memory.pet_id,
    original_photo: memory.user_photo_url,
    scene: memory.scene,
    format: resolveImageFormat(memory.format || DEFAULT_IMAGE_FORMAT),
    preview_image: memory.preview_image_url || null,
    hd_image:
      memory.payment_status === "paid" || memory.free_unlocked_at
        ? memory.hd_image_url || memory.result_image_url
        : null,
    status: memory.status,
    created_at: memory.created_at,
  };
}
