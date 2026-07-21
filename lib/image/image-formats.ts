export const imageFormats = {
  instagramPortrait: {
    width: 1080,
    height: 1350,
    ratio: "4:5",
  },
  square: {
    width: 1080,
    height: 1080,
    ratio: "1:1",
  },
  story: {
    width: 1080,
    height: 1920,
    ratio: "9:16",
  },
  landscape: {
    width: 1280,
    height: 720,
    ratio: "16:9",
  },
} as const;

export type ImageFormat = keyof typeof imageFormats;

export const DEFAULT_IMAGE_FORMAT: ImageFormat = "instagramPortrait";

export function isImageFormat(value: unknown): value is ImageFormat {
  return typeof value === "string" && value in imageFormats;
}

export function resolveImageFormat(value: unknown): ImageFormat {
  return isImageFormat(value) ? value : DEFAULT_IMAGE_FORMAT;
}

export function getImageFormat(value: unknown) {
  return imageFormats[resolveImageFormat(value)];
}

const openAIRequestSizes: Record<ImageFormat, string> = {
  instagramPortrait: "1024x1536",
  square: "1024x1024",
  story: "1024x1536",
  landscape: "1536x1024",
};

const volcengineRequestSizes: Record<ImageFormat, string> = {
  instagramPortrait: "1760x2200",
  square: "2048x2048",
  story: "1440x2560",
  landscape: "2560x1440",
};

export function getProviderRequestSize(
  provider: "openai" | "volcengine",
  format: ImageFormat,
) {
  return provider === "openai"
    ? openAIRequestSizes[format]
    : volcengineRequestSizes[format];
}
