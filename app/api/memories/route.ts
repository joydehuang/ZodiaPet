import { NextResponse } from "next/server";
import { SCENES, SceneType } from "@/lib/memory";
import {
  petIdentityService,
  PetIdentityError,
} from "@/lib/pet-identity";
import { createMemory } from "@/lib/memories/repository";
import { saveAsset } from "@/lib/memories/storage";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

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
    const form = await request.formData();
    const photo = form.get("photo");
    const generationSource = form.get("generationSource");
    const scene = form.get("scene") as SceneType;
    const petId = form.get("petId");

    if (!validImage(photo)) {
      return NextResponse.json(
        { error: "Upload a JPG, PNG or WebP under 10 MB." },
        { status: 400 },
      );
    }
    if (!validImage(generationSource)) {
      return NextResponse.json(
        { error: "Could not prepare the identity reference sheet." },
        { status: 400 },
      );
    }
    if (!SCENES[scene] || typeof petId !== "string") {
      return NextResponse.json(
        { error: "Choose a scene and companion." },
        { status: 400 },
      );
    }

    const identity = await petIdentityService.loadPetIdentity(petId);
    const prompt = petIdentityService.buildGenerationPrompt(identity, scene);
    const userPhotoUrl = await saveAsset(
      "memory-inputs",
      photo as File,
      (photo as File).name,
    );
    const generationSourceUrl = await saveAsset(
      "memory-inputs",
      generationSource as File,
      `${petId}-identity-reference.jpg`,
    );
    const memory = await createMemory({
      user_id: null,
      pet_id: identity.pet_id,
      pet_name: identity.name,
      scene,
      user_photo_url: userPhotoUrl,
      generation_source_url: generationSourceUrl,
      prompt,
      pet_snapshot: identity as unknown as Record<string, unknown>,
      status: "created",
      payment_status: "unpaid",
      result_image_url: null,
    });
    return NextResponse.json(memory, { status: 201 });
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
