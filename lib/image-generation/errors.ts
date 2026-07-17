import {
  ImageGenerationErrorCode,
  ImageGenerationProviderId,
  PublicImageGenerationError,
} from "./types";

type ImageGenerationErrorOptions = {
  code: ImageGenerationErrorCode;
  message: string;
  publicMessage: string;
  retryable: boolean;
  status: number;
  provider?: ImageGenerationProviderId;
  cause?: unknown;
};

export class ImageGenerationError extends Error {
  readonly code: ImageGenerationErrorCode;
  readonly publicMessage: string;
  readonly retryable: boolean;
  readonly status: number;
  readonly provider?: ImageGenerationProviderId;

  constructor(options: ImageGenerationErrorOptions) {
    super(options.message, { cause: options.cause });
    this.name = "ImageGenerationError";
    this.code = options.code;
    this.publicMessage = options.publicMessage;
    this.retryable = options.retryable;
    this.status = options.status;
    this.provider = options.provider;
  }

  toPublic(): PublicImageGenerationError {
    return {
      code: this.code,
      message: this.publicMessage,
      retryable: this.retryable,
    };
  }
}

export function normalizeImageGenerationError(
  error: unknown,
  provider?: ImageGenerationProviderId,
): ImageGenerationError {
  if (error instanceof ImageGenerationError) return error;

  const message = error instanceof Error ? error.message : "Unknown image generation error";
  return new ImageGenerationError({
    code: "generation_failed",
    message,
    publicMessage:
      "We couldn't create your memory this time. Please wait a moment and try again.",
    retryable: true,
    status: 502,
    provider,
    cause: error,
  });
}

export function providerConfigurationError(
  message: string,
  provider?: ImageGenerationProviderId,
) {
  return new ImageGenerationError({
    code: "configuration_error",
    message,
    publicMessage:
      "The image studio is temporarily unavailable. Please try again later.",
    retryable: false,
    status: 503,
    provider,
  });
}
