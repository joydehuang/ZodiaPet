import { NextResponse } from "next/server";
import {
  claimMemoriesForOwner,
  listMemoriesForOwner,
} from "@/lib/memories/repository";
import { toPublicAiMemory } from "@/lib/memories/types";
import { petIdentityService } from "@/lib/pet-identity";
import {
  ensureAnonymousUser,
  validAnonymousUserId,
} from "@/lib/profile/repository";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let input: { userId?: unknown; companionIds?: unknown };
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!validAnonymousUserId(input.userId)) {
    return NextResponse.json({ error: "Invalid local user." }, { status: 400 });
  }
  const companionIds = Array.isArray(input.companionIds)
    ? Array.from(new Set<unknown>(input.companionIds))
        .filter((id): id is string => typeof id === "string" && id.length <= 100)
        .slice(0, 20)
    : [];

  try {
    await ensureAnonymousUser(input.userId);
    await claimMemoriesForOwner(input.userId, companionIds);
    const [memories, companionResults] = await Promise.all([
      listMemoriesForOwner(input.userId),
      Promise.allSettled(
        companionIds.map((id) => petIdentityService.loadPetIdentity(id)),
      ),
    ]);
    const companions = companionResults.flatMap((result) => {
      if (result.status !== "fulfilled") return [];
      const identity = result.value;
      const metadata = identity.metadata || {};
      return [
        {
          id: identity.pet_id,
          name: identity.name,
          type: identity.species,
          image_url: `/api/pets/${encodeURIComponent(identity.pet_id)}/reference`,
          zodiac:
            typeof metadata.zodiac === "string" ? metadata.zodiac : null,
          birthday:
            typeof metadata.birthday === "string" ? metadata.birthday : null,
          created_at: identity.created_at,
          status: "Your First Companion",
        },
      ];
    });

    return NextResponse.json(
      {
        user: { id: input.userId },
        companions,
        memories: memories.map(toPublicAiMemory),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[profile] Could not load universe", error);
    return NextResponse.json(
      { error: "Your magical universe could not be opened." },
      { status: 500 },
    );
  }
}
