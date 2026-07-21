import {
  InferenceClient,
  type InferenceProviderOrPolicy,
} from "@huggingface/inference";
import { ImageGenerationError, providerConfigurationError } from "./errors";
import {
  ImageGenerationInput,
  ImageGenerationProvider,
  ImageGenerationResult,
} from "./types";

export const DEFAULT_HF_MODEL = "black-forest-labs/FLUX.2-klein-9B";
const DEFAULT_HF_INFERENCE_PROVIDER = "fal-ai";

function statusFrom(error: unknown) {
  if (!error || typeof error !== "object") return undefined;
  const candidate = error as {
    status?: unknown;
    statusCode?: unknown;
    response?: { status?: unknown };
  };
  const status =
    candidate.status ?? candidate.statusCode ?? candidate.response?.status;
  return typeof status === "number" ? status : undefined;
}

function classifyHuggingFaceError(error: unknown): ImageGenerationError {
  const message =
    error instanceof Error ? error.message : "Unknown Hugging Face provider error";
  const lower = message.toLowerCase();
  const status = statusFrom(error);
  const shared = {
    message: `Hugging Face image generation failed: ${message}`,
    provider: "huggingface" as const,
    cause: error,
  };

  if (
    lower.includes("depleted") ||
    lower.includes("quota") ||
    lower.includes("included credits") ||
    lower.includes("insufficient credit") ||
    lower.includes("insufficient balance")
  ) {
    return new ImageGenerationError({
      ...shared,
      code: "quota_exceeded",
      publicMessage:
        "The image studio has reached its current usage limit. Please try again later.",
      retryable: false,
      status: 503,
    });
  }

  if (
    status === 401 ||
    status === 403 ||
    lower.includes("unauthorized") ||
    lower.includes("invalid token")
  ) {
    return new ImageGenerationError({
      ...shared,
      code: "authentication_error",
      publicMessage:
        "The image studio is temporarily unavailable. Please try again later.",
      retryable: false,
      status: 503,
    });
  }

  if (status === 429 || lower.includes("rate limit") || lower.includes("too many requests")) {
    return new ImageGenerationError({
      ...shared,
      code: "rate_limited",
      publicMessage:
        "The image studio is busy right now. Please wait a moment and try again.",
      retryable: true,
      status: 429,
    });
  }

  if (
    lower.includes("safety") ||
    lower.includes("content policy") ||
    lower.includes("nsfw")
  ) {
    return new ImageGenerationError({
      ...shared,
      code: "content_rejected",
      publicMessage:
        "We couldn't use this photo or scene. Try another clear photo or a different scene.",
      retryable: false,
      status: 422,
    });
  }

  if (
    status === 502 ||
    status === 503 ||
    status === 504 ||
    lower.includes("timeout") ||
    lower.includes("timed out") ||
    lower.includes("network") ||
    lower.includes("fetch failed") ||
    lower.includes("econnreset")
  ) {
    return new ImageGenerationError({
      ...shared,
      code: "provider_unavailable",
      publicMessage:
        "The image studio is resting for a moment. Please try again shortly.",
      retryable: true,
      status: 503,
    });
  }

  return new ImageGenerationError({
    ...shared,
    code: "generation_failed",
    publicMessage:
      "We couldn't create your memory this time. Please wait a moment and try again.",
    retryable: true,
    status: 502,
  });
}

export class HuggingFaceImageProvider implements ImageGenerationProvider {
  readonly id = "huggingface" as const;
  readonly model: string;
  private readonly inferenceProvider: InferenceProviderOrPolicy;
  private readonly client?: InferenceClient;

  constructor(token = process.env.HF_TOKEN) {
    this.model = process.env.HF_IMAGE_MODEL || DEFAULT_HF_MODEL;
    this.inferenceProvider = (process.env.HF_INFERENCE_PROVIDER ||
      DEFAULT_HF_INFERENCE_PROVIDER) as InferenceProviderOrPolicy;
    if (token) this.client = new InferenceClient(token);
  }

  async generate({
    source_image,
    user_image,
    prompt,
  }: ImageGenerationInput): Promise<ImageGenerationResult> {
    if (!this.client) {
      throw providerConfigurationError(
        "HF_TOKEN is not configured.",
        this.id,
      );
    }

    try {
      const image = await this.client.imageToImage({
        model: this.model,
        provider: this.inferenceProvider,
        inputs: source_image || user_image,
        parameters: {
          prompt,
          negative_prompt:
            "split image, split screen, diptych, triptych, collage, multiple panels, storyboard, comic layout, poster composition, before and after, multiple scenes, multiple locations, separate sky section, separate landscape section, different identity, altered face, extra people, extra limbs, duplicate pet, extra animals, text, watermark, border, low quality, blurry",
          guidance_scale: 3.5,
          num_inference_steps: 8,
        },
      });

      if (!(image instanceof Blob) || image.size === 0) {
        throw new ImageGenerationError({
          code: "invalid_response",
          message: "Hugging Face returned an empty image.",
          publicMessage:
            "The image studio returned an incomplete memory. Please try again.",
          retryable: true,
          status: 502,
          provider: this.id,
        });
      }

      return {
        generated_memory_image: image,
        provider: this.id,
        model: this.model,
      };
    } catch (error) {
      if (error instanceof ImageGenerationError) throw error;
      throw classifyHuggingFaceError(error);
    }
  }
}
