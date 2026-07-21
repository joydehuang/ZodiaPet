import { ImageGenerationError, providerConfigurationError } from "./errors";
import {
  ImageGenerationInput,
  ImageGenerationOutput,
  ImageProvider,
} from "./types";
import { getProviderRequestSize } from "@/lib/image/image-formats";

const VOLCENGINE_IMAGE_GENERATIONS_URL =
  "https://ark.cn-beijing.volces.com/api/v3/images/generations";

export const DEFAULT_VOLCENGINE_IMAGE_MODEL =
  "doubao-seedream-4-5-251128";

type VolcengineErrorBody = {
  code?: string;
  message?: string;
  error?: {
    code?: string;
    message?: string;
    type?: string;
  };
};

type VolcengineImageBody = VolcengineErrorBody & {
  model?: string;
  data?: Array<{
    b64_json?: string;
    url?: string;
  }>;
};

function errorDetails(body: VolcengineErrorBody) {
  return {
    code: body.error?.code || body.code || "",
    message:
      body.error?.message || body.message || "Volcengine Ark request failed.",
  };
}

function classifyVolcengineError(
  status: number,
  body: VolcengineErrorBody,
): ImageGenerationError {
  const details = errorDetails(body);
  const lower = `${details.code} ${details.message}`.toLowerCase();
  const shared = {
    message: `Volcengine Seedream image generation failed: ${details.message}`,
    provider: "volcengine" as const,
  };

  if (
    lower.includes("balance") ||
    lower.includes("quota") ||
    lower.includes("credit") ||
    lower.includes("overdue") ||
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

  if (
    status === 401 ||
    status === 403 ||
    lower.includes("authentication") ||
    lower.includes("invalid api key") ||
    lower.includes("unauthorized")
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

  if (
    lower.includes("sensitive") ||
    lower.includes("content policy") ||
    lower.includes("risk") ||
    lower.includes("moderation")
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

  if (status === 429 || lower.includes("rate limit")) {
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
      "We couldn't create your memory this time. Please check the photo and try again.",
    retryable: true,
    status: 502,
  });
}

function supportedInputType(blob: Blob) {
  return blob.type === "image/jpeg" || blob.type === "image/png";
}

async function imageDataUrl(image: Blob) {
  if (!supportedInputType(image)) {
    throw new ImageGenerationError({
      code: "content_rejected",
      message: `Seedream requires JPEG or PNG input, received ${image.type || "unknown"}.`,
      publicMessage:
        "This photo format could not be prepared. Please upload a JPG or PNG image.",
      retryable: false,
      status: 422,
      provider: "volcengine",
    });
  }
  if (image.size === 0 || image.size > 10 * 1024 * 1024) {
    throw new ImageGenerationError({
      code: "content_rejected",
      message: `Seedream input image has an invalid size: ${image.size}.`,
      publicMessage: "Please upload a clear photo smaller than 10 MB.",
      retryable: false,
      status: 422,
      provider: "volcengine",
    });
  }
  const encoded = Buffer.from(await image.arrayBuffer()).toString("base64");
  return `data:${image.type};base64,${encoded}`;
}

function generatedImageType(encoded: string) {
  if (encoded.startsWith("iVBOR")) return "image/png";
  if (encoded.startsWith("UklGR")) return "image/webp";
  return "image/jpeg";
}

async function imageFromResponse(body: VolcengineImageBody) {
  const item = body.data?.[0];
  if (item?.b64_json) {
    return new Blob([Buffer.from(item.b64_json, "base64")], {
      type: generatedImageType(item.b64_json),
    });
  }

  // Keep URL responses compatible with model versions that ignore b64_json.
  if (item?.url) {
    const response = await fetch(item.url);
    if (response.ok) return response.blob();
  }

  throw new ImageGenerationError({
    code: "invalid_response",
    message: "Volcengine Seedream returned no usable image.",
    publicMessage:
      "The image studio returned an incomplete memory. Please try again.",
    retryable: true,
    status: 502,
    provider: "volcengine",
  });
}

export class VolcengineSeedreamProvider implements ImageProvider {
  readonly id = "volcengine" as const;
  readonly model: string;
  private readonly apiKey?: string;
  private readonly baseUrl: string;

  constructor(apiKey = process.env.VOLCENGINE_ARK_API_KEY) {
    this.apiKey = apiKey;
    this.model =
      process.env.VOLCENGINE_IMAGE_MODEL || DEFAULT_VOLCENGINE_IMAGE_MODEL;
    this.baseUrl =
      process.env.VOLCENGINE_IMAGE_API_URL ||
      VOLCENGINE_IMAGE_GENERATIONS_URL;
  }

  async generate(
    input: ImageGenerationInput,
  ): Promise<ImageGenerationOutput> {
    if (!this.apiKey) {
      throw providerConfigurationError(
        "VOLCENGINE_ARK_API_KEY is not configured.",
        this.id,
      );
    }

    const referenceImages = [
      input.user_image,
      input.companion_reference_image,
    ];
    const images = await Promise.all(referenceImages.map(imageDataUrl));
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      Number(process.env.VOLCENGINE_IMAGE_TIMEOUT_MS || 240_000),
    );

    let response: Response;
    try {
      response = await fetch(this.baseUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.model,
          prompt: input.prompt,
          image: images,
          size:
            process.env.VOLCENGINE_IMAGE_SIZE ||
            getProviderRequestSize("volcengine", input.format),
          sequential_image_generation: "disabled",
          stream: false,
          response_format: "b64_json",
          watermark: process.env.VOLCENGINE_IMAGE_WATERMARK === "true",
        }),
        signal: controller.signal,
      });
    } catch (error) {
      throw new ImageGenerationError({
        code: "provider_unavailable",
        message: `Volcengine Seedream network error: ${
          error instanceof Error ? error.message : "Unknown network error"
        }`,
        publicMessage:
          "The image studio is resting for a moment. Please try again shortly.",
        retryable: true,
        status: 503,
        provider: this.id,
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
    }

    let body: VolcengineImageBody;
    try {
      body = (await response.json()) as VolcengineImageBody;
    } catch (error) {
      throw new ImageGenerationError({
        code: "invalid_response",
        message: "Volcengine Seedream returned invalid JSON.",
        publicMessage:
          "The image studio returned an incomplete memory. Please try again.",
        retryable: true,
        status: 502,
        provider: this.id,
        cause: error,
      });
    }

    if (!response.ok) throw classifyVolcengineError(response.status, body);
    const image = await imageFromResponse(body);
    if (image.size === 0 || !image.type.startsWith("image/")) {
      throw new ImageGenerationError({
        code: "invalid_response",
        message: "Volcengine Seedream returned an empty or invalid image.",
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
      model: body.model || this.model,
    };
  }
}
