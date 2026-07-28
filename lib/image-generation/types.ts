import { ImageFormat } from "@/lib/image/image-formats";

export const IMAGE_GENERATION_PROVIDER_IDS = [
  "openai",
  "volcengine",
  "replicate",
  "huggingface",
] as const;

export type ImageGenerationProviderId =
  (typeof IMAGE_GENERATION_PROVIDER_IDS)[number];

export interface ImageGenerationInput {
  user_image: Blob;
  companion_reference_image: Blob;
  scene: string;
  format: ImageFormat;
  prompt: string;
  /** Internal generation identifier sent to Creem moderation for auditability. */
  external_id?: string;
  source_image?: Blob;
}

export interface ImageGenerationOutput {
  generated_memory_image: Blob;
  provider: ImageGenerationProviderId;
  model: string;
}

export interface ImageProvider {
  readonly id: ImageGenerationProviderId;
  readonly model: string;
  generate(input: ImageGenerationInput): Promise<ImageGenerationOutput>;
}

export type ImageProviderFactory = () => ImageProvider;

// Backward-compatible names for server modules that have not migrated yet.
export type ImageGenerationProvider = ImageProvider;
export type ImageGenerationProviderFactory = ImageProviderFactory;
export type ImageGenerationResult = ImageGenerationOutput;

export type ImageGenerationErrorCode =
  | "configuration_error"
  | "authentication_error"
  | "quota_exceeded"
  | "rate_limited"
  | "content_rejected"
  | "provider_unavailable"
  | "invalid_response"
  | "generation_failed";

export interface PublicImageGenerationError {
  code: ImageGenerationErrorCode;
  message: string;
  retryable: boolean;
}
