import { HuggingFaceImageProvider } from "./huggingface";
import { OpenAIImageProvider } from "./openai";
import { VolcengineSeedreamProvider } from "./volcengine";
import {
  getImageProvider,
  getImageGenerationProvider,
  registerImageProvider,
  registerImageGenerationProvider,
} from "./registry";
import { imageGenerationService } from "./service";

registerImageProvider("openai", () => new OpenAIImageProvider());
registerImageProvider(
  "volcengine",
  () => new VolcengineSeedreamProvider(),
);
registerImageProvider(
  "huggingface",
  () => new HuggingFaceImageProvider(),
);

export async function generateImage(
  input: import("./types").ImageGenerationInput,
) {
  return imageGenerationService.generate(input);
}

export {
  getImageProvider,
  getImageGenerationProvider,
  imageGenerationService,
  registerImageProvider,
  registerImageGenerationProvider,
};
export {
  ImageGenerationError,
  normalizeImageGenerationError,
} from "./errors";
export { OpenAIImageProvider, DEFAULT_OPENAI_IMAGE_MODEL } from "./openai";
export {
  VolcengineSeedreamProvider,
  DEFAULT_VOLCENGINE_IMAGE_MODEL,
} from "./volcengine";
export { ImageGenerationService } from "./service";
export type {
  ImageGenerationInput,
  ImageGenerationOutput,
  ImageGenerationProvider,
  ImageGenerationProviderFactory,
  ImageGenerationProviderId,
  ImageGenerationResult,
  ImageProvider,
  ImageProviderFactory,
  PublicImageGenerationError,
} from "./types";
