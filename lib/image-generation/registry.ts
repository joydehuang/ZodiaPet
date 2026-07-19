import {
  IMAGE_GENERATION_PROVIDER_IDS,
  ImageProvider,
  ImageProviderFactory,
  ImageGenerationProviderId,
} from "./types";
import { providerConfigurationError } from "./errors";

const providerFactories = new Map<
  ImageGenerationProviderId,
  ImageProviderFactory
>();

export function registerImageProvider(
  id: ImageGenerationProviderId,
  factory: ImageProviderFactory,
) {
  providerFactories.set(id, factory);
}

export const registerImageGenerationProvider = registerImageProvider;

function configuredProviderId(): ImageGenerationProviderId {
  const configured = process.env.IMAGE_GENERATION_PROVIDER || "volcengine";
  if (
    !IMAGE_GENERATION_PROVIDER_IDS.includes(
      configured as ImageGenerationProviderId,
    )
  ) {
    throw providerConfigurationError(
      `Unknown image generation provider: ${configured}`,
    );
  }
  return configured as ImageGenerationProviderId;
}

export function getImageProvider(
  id: ImageGenerationProviderId = configuredProviderId(),
): ImageProvider {
  const factory = providerFactories.get(id);
  if (!factory) {
    throw providerConfigurationError(
      `Image generation provider adapter is not registered: ${id}`,
      id,
    );
  }
  return factory();
}

export const getImageGenerationProvider = getImageProvider;
