export const IMAGE_GENERATION_PROVIDER_IDS = [
  "huggingface",
  "openai",
  "replicate",
] as const;

export type ImageGenerationProviderId =
  (typeof IMAGE_GENERATION_PROVIDER_IDS)[number];

export interface ImageGenerationInput {
  sourceImage: Blob;
  prompt: string;
  referenceImages?: ImageReference[];
}

export type ImageReferenceRole = "person" | "pet";

export interface ImageReference {
  role: ImageReferenceRole;
  image: Blob;
}

export interface ImageGenerationResult {
  image: Blob;
  provider: ImageGenerationProviderId;
  model: string;
}

export interface ImageGenerationProvider {
  readonly id: ImageGenerationProviderId;
  readonly model: string;
  generate(input: ImageGenerationInput): Promise<ImageGenerationResult>;
}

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

export type ImageGenerationProviderFactory = () => ImageGenerationProvider;
