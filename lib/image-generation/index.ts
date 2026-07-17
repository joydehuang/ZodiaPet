import { HuggingFaceImageProvider } from "./huggingface";
import {
  generateImage,
  getImageGenerationProvider,
  registerImageGenerationProvider,
} from "./registry";

registerImageGenerationProvider(
  "huggingface",
  () => new HuggingFaceImageProvider(),
);

export { generateImage, getImageGenerationProvider, registerImageGenerationProvider };
export {
  ImageGenerationError,
  normalizeImageGenerationError,
} from "./errors";
export type {
  ImageGenerationInput,
  ImageReference,
  ImageReferenceRole,
  ImageGenerationProvider,
  ImageGenerationProviderFactory,
  ImageGenerationProviderId,
  ImageGenerationResult,
  PublicImageGenerationError,
} from "./types";
