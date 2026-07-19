import { NextResponse } from "next/server";
import { normalizeImageGenerationError } from "@/lib/image-generation";
import { memoryGeneratorService } from "@/lib/image/memory-generator";
import { getMemory, updateMemory } from "@/lib/memories/repository";
import { loadAsset, saveAsset } from "@/lib/memories/storage";
import {
  petIdentityService,
  PetIdentityError,
} from "@/lib/pet-identity";

export const maxDuration = 300;

function imageExtension(image: Blob) {
  if (image.type === "image/jpeg") return "jpg";
  if (image.type === "image/webp") return "webp";
  return "png";
}

export async function POST(request: Request) {
  let memoryId = "";

  let body: { memoryId?: unknown };
  try {
    body = (await request.json()) as { memoryId?: unknown };
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "invalid_request",
          message: "A valid JSON request body is required.",
          retryable: false,
        },
      },
      { status: 400 },
    );
  }

  try {
    if (typeof body.memoryId !== "string" || !body.memoryId.trim()) {
      return NextResponse.json(
        {
          error: {
            code: "invalid_request",
            message: "memoryId is required.",
            retryable: false,
          },
        },
        { status: 400 },
      );
    }
    memoryId = body.memoryId;

    const memory = await getMemory(memoryId);
    if (!memory) {
      return NextResponse.json(
        {
          error: {
            code: "not_found",
            message: "Memory not found.",
            retryable: false,
          },
        },
        { status: 404 },
      );
    }
    if (memory.status === "completed") return NextResponse.json(memory);
    if (memory.status === "generating") {
      return NextResponse.json(memory, { status: 202 });
    }

    const identity = await petIdentityService.loadPetIdentity(memory.pet_id);
    const ariaForm = petIdentityService.getAriaFormContext(identity);
    const prompt = petIdentityService.buildGenerationPrompt(identity, memory.scene);
    await updateMemory(memoryId, {
      status: "generating",
      error_message: undefined,
      prompt,
    });

    const [userPhoto, petReference, sourceImage, formBackground] = await Promise.all([
      loadAsset(memory.user_photo_url, new URL(request.url).origin),
      petIdentityService.loadReferenceImage(
        identity,
        new URL(request.url).origin,
      ),
      loadAsset(
        memory.generation_source_url || memory.user_photo_url,
        new URL(request.url).origin,
      ),
      ariaForm
        ? loadAsset(
            ariaForm.form.backgroundImage,
            new URL(request.url).origin,
          )
        : Promise.resolve(undefined),
    ]);
    const result = await memoryGeneratorService.generate({
      userImage: userPhoto,
      companionReferenceImage: petReference,
      companionFormBackground: formBackground,
      companionDNA: identity,
      scene: memory.scene,
      generationSource: sourceImage,
    });
    const resultUrl = await saveAsset(
      "memory-results",
      result.previewImage,
      `${memoryId}.${imageExtension(result.previewImage)}`,
    );
    const completed = await updateMemory(memoryId, {
      status: "completed",
      result_image_url: resultUrl,
      error_message: undefined,
    });
    return NextResponse.json(completed);
  } catch (error) {
    let publicMessage: string;
    let status: number;
    let publicError: { code: string; message: string; retryable: boolean };
    let logCode: string;
    let logProvider: string | undefined;
    let logMessage: string;

    if (error instanceof PetIdentityError) {
      publicMessage = error.publicMessage;
      status = error.status;
      publicError = {
        code: "pet_identity_error",
        message: error.publicMessage,
        retryable: false,
      };
      logCode = "pet_identity_error";
      logProvider = undefined;
      logMessage = error.message;
    } else {
      const failure = normalizeImageGenerationError(error);
      publicMessage = failure.publicMessage;
      status = failure.status;
      publicError = failure.toPublic();
      logCode = failure.code;
      logProvider = failure.provider;
      logMessage = failure.message;
    }
    console.error("AI memory generation failed", {
      memoryId,
      code: logCode,
      provider: logProvider,
      message: logMessage,
    });

    if (memoryId) {
      try {
        await updateMemory(memoryId, {
          status: "failed",
          error_message: publicMessage,
        });
      } catch (persistenceError) {
        console.error("Could not persist AI memory failure", persistenceError);
      }
    }

    return NextResponse.json(
      { error: publicError },
      { status },
    );
  }
}
