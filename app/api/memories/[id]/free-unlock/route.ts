import { NextResponse } from "next/server";
import { freeUnlockModeEnabled } from "@/lib/memories/access";
import { getMemory, updateMemory } from "@/lib/memories/repository";
import { toPublicAiMemory } from "@/lib/memories/types";

export async function POST(
  _request: Request,
  { params }: { params: { id: string } },
) {
  if (!freeUnlockModeEnabled()) {
    return NextResponse.json(
      { error: "The early explorer reward is not active." },
      { status: 404 },
    );
  }

  const memory = await getMemory(params.id);
  if (!memory || memory.status !== "completed") {
    return NextResponse.json(
      { error: "This memory is not ready to unlock." },
      { status: 409 },
    );
  }

  if (!memory.hd_image_url && !memory.result_image_url) {
    return NextResponse.json(
      { error: "The original memory image is not ready." },
      { status: 409 },
    );
  }

  const unlocked = memory.free_unlocked_at
    ? memory
    : await updateMemory(memory.id, {
        free_unlocked_at: new Date().toISOString(),
        unlock_method: "early_reward",
      });

  return NextResponse.json(toPublicAiMemory(unlocked), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
