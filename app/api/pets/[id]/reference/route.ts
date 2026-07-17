import { NextResponse } from "next/server";
import {
  petIdentityService,
  PetIdentityError,
} from "@/lib/pet-identity";

export async function GET(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const identity = await petIdentityService.loadPetIdentity(params.id);
    const image = await petIdentityService.loadReferenceImage(
      identity,
      new URL(request.url).origin,
    );
    return new NextResponse(image, {
      headers: {
        "Content-Type": image.type || "image/png",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof PetIdentityError) {
      return NextResponse.json(
        { error: error.publicMessage },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Could not load pet reference image." },
      { status: 500 },
    );
  }
}
