import { imageGenerationService } from "@/lib/image-generation";
import { DEFAULT_IMAGE_FORMAT, ImageFormat } from "@/lib/image/image-formats";
import { SceneType } from "@/lib/memory";
import { petIdentityService, PetDNA } from "@/lib/pet-identity";

export type MemoryGeneratorInput = {
  memoryId: string;
  userImage: Blob;
  companionReferenceImage: Blob;
  companionDNA: PetDNA;
  scene: SceneType;
  format?: ImageFormat;
  generationSource?: Blob;
};

export type MemoryGeneratorOutput = {
  originalImage: Blob;
  status: "completed";
};

export class MemoryGeneratorService {
  async generate(input: MemoryGeneratorInput): Promise<MemoryGeneratorOutput> {
    const prompt = petIdentityService.buildGenerationPrompt(
      input.companionDNA,
      input.scene,
      input.format,
    );

    petIdentityService.assertPetConsistency({
      identity: input.companionDNA,
      prompt,
      referenceImage: input.companionReferenceImage,
    });

    const result = await imageGenerationService.generate({
      user_image: input.userImage,
      companion_reference_image: input.companionReferenceImage,
      scene: input.scene,
      format: input.format || DEFAULT_IMAGE_FORMAT,
      prompt,
      external_id: `memory_${input.memoryId}`,
      source_image: input.generationSource,
    });

    petIdentityService.assertPetConsistency({
      identity: input.companionDNA,
      prompt,
      referenceImage: input.companionReferenceImage,
      resultImage: result.generated_memory_image,
    });

    return {
      originalImage: result.generated_memory_image,
      status: "completed",
    };
  }
}

export const memoryGeneratorService = new MemoryGeneratorService();
