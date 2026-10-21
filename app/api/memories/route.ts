import { NextResponse } from "next/server";
import {
  DEFAULT_IMAGE_FORMAT,
  isImageFormat,
} from "@/lib/image/image-formats";
import {
  isMemoryMediaType,
  SCENES,
  SceneType,
} from "@/lib/memory";
import {
  petIdentityService,
  PetIdentityError,
} from "@/lib/pet-identity";
import { createMemory, getMemory } from "@/lib/memories/repository";
import { prepareMemoryForDisplay } from "@/lib/memories/preview";
import { saveAsset } from "@/lib/memories/storage";
import { toPublicAiMemory } from "@/lib/memories/types";
import { getMemoryQuotaStatus } from "@/lib/memories/quota";
import {
  ensureAnonymousUser,
  validAnonymousUserId,
} from "@/lib/profile/repository";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Memory ID is required." }, { status: 400 });
  }

  const memory = await getMemory(id);
  if (!memory) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }

  try {
    const ready = await prepareMemoryForDisplay(
      memory,
      new URL(request.url).origin,
    );
    // Same share-safe shape as GET /api/memories/[id]. The result page polls this.
    return NextResponse.json(toPublicAiMemory(ready), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[memory-preview] Could not prepare public preview", error);
    return NextResponse.json(
      { error: "The memory preview could not be prepared." },
      { status: 500 },
    );
  }
}

function validImage(value: FormDataEntryValue | null) {
  return (
    value instanceof File &&
    /^image\/(jpeg|png|webp)$/.test(value.type) &&
    value.size > 0 &&
    value.size <= MAX_IMAGE_SIZE
  );
}

export async function POST(request: Request) {
  try {
    const quota = await getMemoryQuotaStatus();
    if (quota.enabled && quota.remaining === 0) {
      return NextResponse.json(
        {
          error:
            "Our first 100 magical memory spots have been claimed. Your companion is still safely saved for the next opening.",
          code: "early_access_full",
          quota,
        },
        { status: 403 },
      );
    }

    const form = await request.formData();
    const photo = form.get("photo");
    const generationSource = form.get("generationSource");
    const scene = form.get("scene") as SceneType;
    const petId = form.get("petId");
    const requestedFormat = form.get("format");
    const mediaType = form.get("mediaType");
    const ownerId = form.get("ownerId");

    if (!validImage(photo)) {
      return NextResponse.json(
        { error: "Upload a JPG, PNG or WebP under 10 MB." },
        { status: 400 },
      );
    }
    if (!SCENES[scene] || typeof petId !== "string") {
      return NextResponse.json(
        { error: "Choose a scene and companion." },
        { status: 400 },
      );
    }
    if (requestedFormat !== null && !isImageFormat(requestedFormat)) {
      return NextResponse.json(
        { error: "Choose a supported memory format." },
        { status: 400 },
      );
    }
    if (!isMemoryMediaType(mediaType)) {
      return NextResponse.json(
        { error: "Choose a Photo Memory or Video Memory." },
        { status: 400 },
      );
    }
    if (!validAnonymousUserId(ownerId)) {
      return NextResponse.json(
        { error: "Your local profile could not be identified." },
        { status: 400 },
      );
    }
    await ensureAnonymousUser(ownerId);

    const identity = await petIdentityService.loadPetIdentity(petId);
    const format = isImageFormat(requestedFormat)
      ? requestedFormat
      : DEFAULT_IMAGE_FORMAT;
    const prompt = petIdentityService.buildGenerationPrompt(
      identity,
      scene,
      format,
    );
    const userPhotoUrl = await saveAsset(
      "memory-inputs",
      photo as File,
      (photo as File).name,
    );
    const generationSourceUrl = validImage(generationSource)
      ? await saveAsset(
          "memory-inputs",
          generationSource as File,
          `${petId}-identity-reference.jpg`,
        )
      : null;
    const memory = await createMemory({
      user_id: ownerId,
      pet_id: identity.pet_id,
      pet_name: identity.name,
      media_type: mediaType,
      scene,
      format,
      user_photo_url: userPhotoUrl,
      generation_source_url: generationSourceUrl,
      prompt,
      pet_snapshot: identity as unknown as Record<string, unknown>,
      status: "created",
      payment_status: "unpaid",
      purchase_option: null,
      referral_context: null,
      share_count: 0,
      last_shared_at: null,
      result_image_url: null,
      preview_image_url: null,
      hd_image_url: null,
    });
    return NextResponse.json(toPublicAiMemory(memory), { status: 201 });
  } catch (error) {
    if (error instanceof PetIdentityError) {
      return NextResponse.json(
        { error: error.publicMessage },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not create memory." },
      { status: 500 },
    );
  }
}
