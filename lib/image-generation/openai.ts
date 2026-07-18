import { ImageGenerationError, providerConfigurationError } from "./errors";
import {
  ImageGenerationInput,
  ImageGenerationOutput,
  ImageProvider,
} from "./types";

const OPENAI_IMAGES_EDIT_URL = "https://api.openai.com/v1/images/edits";
export const DEFAULT_OPENAI_IMAGE_MODEL = "gpt-image-2";

type OpenAIErrorBody = {
  error?: {
    code?: string;
    message?: string;
    type?: string;
  };
};

type OpenAIImageBody = {
  data?: Array<{ b64_json?: string }>;
};

function imageFilename(prefix: string, image: Blob) {
  if (image.type === "image/jpeg") return `${prefix}.jpg`;
  if (image.type === "image/webp") return `${prefix}.webp`;
  return `${prefix}.png`;
}

function classifyOpenAIError(status: number, body: OpenAIErrorBody) {
  const code = body.error?.code || "";
  const message = body.error?.message || "OpenAI Images API request failed.";
  const lower = `${code} ${message}`.toLowerCase();
  const shared = {
    message: `OpenAI image generation failed: ${message}`,
    provider: "openai" as const,
  };

  if (
    lower.includes("billing") ||
    lower.includes("quota") ||
    lower.includes("insufficient")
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

  if (status === 401 || status === 403) {
    return new ImageGenerationError({
      ...shared,
      code: "authentication_error",
      publicMessage:
        "The image studio is temporarily unavailable. Please try again later.",
      retryable: false,
      status: 503,
    });
  }

  if (
    code === "moderation_blocked" ||
    body.error?.type === "image_generation_user_error"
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

  if (status === 429) {
    return new ImageGenerationError({
      ...shared,
      code: "rate_limited",
      publicMessage:
        "The image studio is busy right now. Please wait a moment and try again.",
      retryable: true,
      status: 429,
    });
  }

  if (status >= 500) {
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

export class OpenAIImageProvider implements ImageProvider {
  readonly id = "openai" as const;
  readonly model: string;
  private readonly apiKey?: string;

  constructor(apiKey = process.env.OPENAI_API_KEY) {
    this.apiKey = apiKey;
    this.model = process.env.OPENAI_IMAGE_MODEL || DEFAULT_OPENAI_IMAGE_MODEL;
  }

  async generate(
    input: ImageGenerationInput,
  ): Promise<ImageGenerationOutput> {
    if (!this.apiKey) {
      throw providerConfigurationError(
        "OPENAI_API_KEY is not configured.",
        this.id,
      );
    }

    const form = new FormData();
    form.set("model", this.model);
    form.set("prompt", input.prompt);
    form.set("quality", process.env.OPENAI_IMAGE_QUALITY || "medium");
    form.set("size", process.env.OPENAI_IMAGE_SIZE || "1024x1024");
    form.set("output_format", "png");
    form.append(
      "image[]",
      input.user_image,
      imageFilename("user-image", input.user_image),
    );
    form.append(
      "image[]",
      input.companion_reference_image,
      imageFilename("companion-reference", input.companion_reference_image),
    );
    if (input.companion_form_background) {
      form.append(
        "image[]",
        input.companion_form_background,
        imageFilename("companion-form", input.companion_form_background),
      );
    }

    let response: Response;
    try {
      response = await fetch(OPENAI_IMAGES_EDIT_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}` },
        body: form,
      });
    } catch (error) {
      throw new ImageGenerationError({
        code: "provider_unavailable",
        message: `OpenAI Images API network error: ${
          error instanceof Error ? error.message : "Unknown network error"
        }`,
        publicMessage:
          "The image studio is resting for a moment. Please try again shortly.",
        retryable: true,
        status: 503,
        provider: this.id,
        cause: error,
      });
    }

    let body: OpenAIErrorBody & OpenAIImageBody;
    try {
      body = (await response.json()) as OpenAIErrorBody & OpenAIImageBody;
    } catch (error) {
      throw new ImageGenerationError({
        code: "invalid_response",
        message: "OpenAI Images API returned invalid JSON.",
        publicMessage:
          "The image studio returned an incomplete memory. Please try again.",
        retryable: true,
        status: 502,
        provider: this.id,
        cause: error,
      });
    }

    if (!response.ok) throw classifyOpenAIError(response.status, body);

    const encoded = body.data?.[0]?.b64_json;
    if (!encoded) {
      throw new ImageGenerationError({
        code: "invalid_response",
        message: "OpenAI Images API returned no base64 image.",
        publicMessage:
          "The image studio returned an incomplete memory. Please try again.",
        retryable: true,
        status: 502,
        provider: this.id,
      });
    }

    return {
      generated_memory_image: new Blob([Buffer.from(encoded, "base64")], {
        type: "image/png",
      }),
      provider: this.id,
      model: this.model,
    };
  }
}
