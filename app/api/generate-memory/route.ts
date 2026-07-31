import { NextResponse } from "next/server";
import {
  createSocialMemoryImage,
} from "@/lib/image/preview-processor";
import { resolveImageFormat } from "@/lib/image/image-formats";
import { normalizeImageGenerationError } from "@/lib/image-generation";
import { memoryGeneratorService } from "@/lib/image/memory-generator";
import { acquireMemoryGenerationLock } from "@/lib/memories/generation-lock";
import {
  claimMemoryGeneration,
  getMemory,
  updateMemory,
} from "@/lib/memories/repository";
import {
  ensureMemoryPreview,
  prepareMemoryForDisplay,
} from "@/lib/memories/preview";
import { reserveMemoryGenerationSlot } from "@/lib/memories/quota";
import { loadAsset, savePrivateAsset } from "@/lib/memories/storage";
import { toPublicAiMemory } from "@/lib/memories/types";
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
  let releaseGenerationLock: (() => void) | undefined;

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
    const generationLock = await acquireMemoryGenerationLock(memoryId);
    releaseGenerationLock = generationLock.release;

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
    const origin = new URL(request.url).origin;
    if (memory.status === "completed") {
      const ready = await ensureMemoryPreview(memory, origin);
      return NextResponse.json(toPublicAiMemory(ready));
    }
    if (memory.status === "generating") {
      const recovered = await prepareMemoryForDisplay(memory, origin);
      return NextResponse.json(toPublicAiMemory(recovered), {
        status: recovered.status === "completed" ? 200 : 202,
      });
    }
    if (generationLock.waited && memory.status === "failed") {
      // This request was a duplicate of the attempt that just failed. Return
      // that result instead of silently charging for an automatic second try.
      return NextResponse.json(toPublicAiMemory(memory));
    }

    const quota = await reserveMemoryGenerationSlot(memoryId);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "early_access_full",
            message:
              "Our first 100 magical memory spots have been claimed. Your companion is still safely saved for the next opening.",
            retryable: false,
          },
          quota,
        },
        { status: 403 },
      );
    }

    const claimedMemory = await claimMemoryGeneration(memoryId);
    if (!claimedMemory) {
      const current = await getMemory(memoryId);
      if (!current) {
        return NextResponse.json(
          { error: { code: "not_found", message: "Memory not found.", retryable: false } },
          { status: 404 },
        );
      }
      const ready =
        current.status === "completed"
          ? await ensureMemoryPreview(current, origin)
          : current;
      return NextResponse.json(toPublicAiMemory(ready), {
        status: ready.status === "generating" ? 202 : 200,
      });
    }

    let workingMemory = claimedMemory;
    let originalImage: Blob;

    if (workingMemory.hd_image_url) {
      // A previous attempt already paid for and saved the original. Only retry
      // the free local preview processing step.
      originalImage = await loadAsset(workingMemory.hd_image_url, origin);
    } else {
      const identity = await petIdentityService.loadPetIdentity(memory.pet_id);
      const format = resolveImageFormat(memory.format);
      const prompt = petIdentityService.buildGenerationPrompt(
        identity,
        memory.scene,
        format,
      );
      workingMemory = await updateMemory(memoryId, { prompt, format });

      const [userPhoto, petReference, sourceImage] =
        await Promise.all([
          loadAsset(memory.user_photo_url, origin),
          petIdentityService.loadMemoryReferenceImage(
            identity,
            memory.scene,
            origin,
          ),
          loadAsset(
            memory.generation_source_url || memory.user_photo_url,
            origin,
          ),
        ]);
      const result = await memoryGeneratorService.generate({
        memoryId,
        userImage: userPhoto,
        companionReferenceImage: petReference,
        companionDNA: identity,
        scene: memory.scene,
        format,
        generationSource: sourceImage,
      });
      originalImage = await createSocialMemoryImage(
        result.originalImage,
        format,
      );
      const hdImageUrl = await savePrivateAsset(
        "memory-originals",
        originalImage,
        `${memoryId}.${imageExtension(originalImage)}`,
      );
      workingMemory = await updateMemory(memoryId, {
        hd_image_url: hdImageUrl,
      });
    }

    // The preview is always derived from the saved original; no second model
    // request is made and both versions depict the exact same moment.
    workingMemory = await ensureMemoryPreview(workingMemory, origin);
    const completed = await updateMemory(memoryId, {
      status: "completed",
      error_message: undefined,
    });
    return NextResponse.json(toPublicAiMemory(completed));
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
  } finally {
    releaseGenerationLock?.();
  }
}
