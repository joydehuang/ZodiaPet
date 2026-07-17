import {
  IMAGE_GENERATION_PROVIDER_IDS,
  ImageGenerationInput,
  ImageGenerationProvider,
  ImageGenerationProviderFactory,
  ImageGenerationProviderId,
  ImageGenerationResult,
} from "./types";
import {
  normalizeImageGenerationError,
  providerConfigurationError,
} from "./errors";

const providerFactories = new Map<
  ImageGenerationProviderId,
  ImageGenerationProviderFactory
>();

export function registerImageGenerationProvider(
  id: ImageGenerationProviderId,
  factory: ImageGenerationProviderFactory,
) {
  providerFactories.set(id, factory);
}

function configuredProviderId(): ImageGenerationProviderId {
  const configured = process.env.IMAGE_GENERATION_PROVIDER || "huggingface";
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

export function getImageGenerationProvider(
  id: ImageGenerationProviderId = configuredProviderId(),
): ImageGenerationProvider {
  const factory = providerFactories.get(id);
  if (!factory) {
    throw providerConfigurationError(
      `Image generation provider adapter is not registered: ${id}`,
      id,
    );
  }
  return factory();
}

export async function generateImage(
  input: ImageGenerationInput,
): Promise<ImageGenerationResult> {
  const provider = getImageGenerationProvider();
  try {
    return await provider.generate(input);
  } catch (error) {
    throw normalizeImageGenerationError(error, provider.id);
  }
}
