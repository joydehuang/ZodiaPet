import { NextResponse } from "next/server";
import {
  petIdentityService,
  PetIdentityError,
} from "@/lib/pet-identity";

export async function GET(
  _: Request,
  { params }: { params: { id: string } },
) {
  try {
    const identity = await petIdentityService.loadPetIdentity(params.id);
    return NextResponse.json(petIdentityService.toPublicPet(identity));
  } catch (error) {
    if (error instanceof PetIdentityError) {
      return NextResponse.json(
        { error: error.publicMessage },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Could not load companion identity." },
      { status: 500 },
    );
  }
}
