import { NextResponse } from "next/server";
import { prepareMemoryForDisplay } from "@/lib/memories/preview";
import { getMemory } from "@/lib/memories/repository";
import { toPublicAiMemory } from "@/lib/memories/types";

export async function GET(
  request: Request,
  { params }: { params: { id: string } },
) {
  const memory = await getMemory(params.id);
  if (!memory) {
    return NextResponse.json({ error: "Memory not found." }, { status: 404 });
  }

  try {
    const ready = await prepareMemoryForDisplay(
      memory,
      new URL(request.url).origin,
    );
    // Share links are unauthenticated. toPublicAiMemory keeps the response
    // to preview URLs and display metadata.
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
