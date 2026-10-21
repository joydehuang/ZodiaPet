import { NextResponse } from "next/server";
import { getMagicLinkUser } from "@/lib/persistence/magic-link";
import { findUserByEmail } from "@/lib/persistence/repository";
import { freeUnlockModeEnabled, isMemoryOwner } from "@/lib/memories/access";
import { getMemory, updateMemory } from "@/lib/memories/repository";
import { toPublicAiMemory } from "@/lib/memories/types";
import { validAnonymousUserId } from "@/lib/profile/repository";

async function callerUserId(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const accessToken = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : "";
  if (accessToken) {
    const session = await getMagicLinkUser(accessToken);
    if (!session?.email) return null;
    const user = await findUserByEmail(session.email);
    return user?.id ?? null;
  }

  const body = (await request.json().catch(() => null)) as {
    userId?: unknown;
  } | null;
  return validAnonymousUserId(body?.userId) ? body.userId : null;
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  if (!freeUnlockModeEnabled()) {
    return NextResponse.json(
      { error: "The early explorer reward is not active." },
      { status: 404 },
    );
  }

  const memory = await getMemory(params.id);
  if (!memory) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }

  const userId = await callerUserId(request);
  if (!userId) {
    return NextResponse.json(
      { error: "Only the owner of this memory can unlock it." },
      { status: 401 },
    );
  }
  if (!isMemoryOwner(memory, userId)) {
    return NextResponse.json(
      { error: "Only the owner of this memory can unlock it." },
      { status: 403 },
    );
  }

  if (memory.status !== "completed") {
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
