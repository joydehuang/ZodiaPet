import { normalizeImageGenerationError } from "./errors";
import { getImageProvider } from "./registry";
import {
  ImageGenerationInput,
  ImageGenerationOutput,
  ImageProvider,
} from "./types";

type ProviderResolver = () => ImageProvider;

export class ImageGenerationService {
  constructor(
    private readonly resolveProvider: ProviderResolver = () =>
      getImageProvider(),
  ) {}

  async generate(
    input: ImageGenerationInput,
  ): Promise<ImageGenerationOutput> {
    const provider = this.resolveProvider();
    try {
      return await provider.generate(input);
    } catch (error) {
      throw normalizeImageGenerationError(error, provider.id);
    }
  }
}

export const imageGenerationService = new ImageGenerationService();
