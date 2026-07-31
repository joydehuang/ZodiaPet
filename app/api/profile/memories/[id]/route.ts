import { NextResponse } from "next/server";
import { getMemory } from "@/lib/memories/repository";
import { toPublicAiMemory } from "@/lib/memories/types";
import { validAnonymousUserId } from "@/lib/profile/repository";

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  const input = (await request.json().catch(() => null)) as {
    userId?: unknown;
  } | null;
  if (!validAnonymousUserId(input?.userId)) {
    return NextResponse.json({ error: "Invalid local user." }, { status: 400 });
  }
  const memory = await getMemory(params.id);
  if (!memory || memory.user_id !== input.userId) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }
  return NextResponse.json(toPublicAiMemory(memory), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
