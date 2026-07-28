import { normalizeImageGenerationError } from "./errors";
import { getImageProvider } from "./registry";
import {
  ImageGenerationInput,
  ImageGenerationOutput,
  ImageProvider,
} from "./types";
import { moderateImagePrompt } from "@/lib/creem-moderation";

type ProviderResolver = () => ImageProvider;

export class ImageGenerationService {
  constructor(
    private readonly resolveProvider: ProviderResolver = () =>
      getImageProvider(),
  ) {}

  async generate(
    input: ImageGenerationInput,
  ): Promise<ImageGenerationOutput> {
    // Compliance boundary: no prompt may reach an image provider unless Creem
    // explicitly allows it. Flagged, denied, malformed, and failed checks all
    // stop here (fail closed).
    await moderateImagePrompt(input.prompt, input.external_id);
    const provider = this.resolveProvider();
    try {
      return await provider.generate(input);
    } catch (error) {
      throw normalizeImageGenerationError(error, provider.id);
    }
  }
}

export const imageGenerationService = new ImageGenerationService();
