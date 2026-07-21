import { NextResponse } from "next/server";
import {
  isMemoryFeedbackChoice,
  saveMemoryFeedback,
} from "@/lib/memories/feedback";
import { getMemory } from "@/lib/memories/repository";

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
  const memory = await getMemory(params.id);
  if (!memory) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as {
    choice?: unknown;
  } | null;
  if (!isMemoryFeedbackChoice(body?.choice)) {
    return NextResponse.json(
      { error: "Choose one of the available feedback options." },
      { status: 400 },
    );
  }

  await saveMemoryFeedback(memory.id, body.choice);
  return NextResponse.json({ saved: true });
}
