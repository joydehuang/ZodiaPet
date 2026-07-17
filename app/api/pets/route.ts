import { NextResponse } from "next/server";
import {
  petIdentityService,
  PetIdentityError,
} from "@/lib/pet-identity";
import { GeneratedPet } from "@/lib/pet-generation";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const petRaw = form.get("pet");
    const reference = form.get("reference");
    if (typeof petRaw !== "string" || !(reference instanceof File)) {
      return NextResponse.json(
        { error: "Pet metadata and reference image are required." },
        { status: 400 },
      );
    }
    if (
      !reference.type.match(/^image\/(jpeg|png|webp)$/) ||
      reference.size > 10 * 1024 * 1024
    ) {
      return NextResponse.json(
        { error: "Pet reference must be a JPG, PNG or WebP under 10 MB." },
        { status: 400 },
      );
    }
    const pet = JSON.parse(petRaw) as GeneratedPet & Record<string, unknown>;
    const identity = await petIdentityService.adoptPet(pet, reference);
    return NextResponse.json(petIdentityService.toPublicPet(identity), {
      status: 201,
    });
  } catch (error) {
    if (error instanceof PetIdentityError) {
      return NextResponse.json(
        { error: error.publicMessage },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save Pet DNA." },
      { status: 500 },
    );
  }
}
