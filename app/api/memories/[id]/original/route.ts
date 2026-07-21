import { NextResponse } from "next/server";
import { getMemory } from "@/lib/memories/repository";
import { loadAsset } from "@/lib/memories/storage";
import { canAccessMemoryOriginal } from "@/lib/memories/access";

export async function GET(
  request: Request,
  { params }: { params: { id: string } },
) {
  const memory = await getMemory(params.id);
  if (!memory || memory.status !== "completed") {
    return NextResponse.json({ error: "The HD memory is not ready." }, { status: 404 });
  }
  if (!canAccessMemoryOriginal(memory)) {
    return NextResponse.json(
      { error: "This HD memory is still locked." },
      { status: 402 },
    );
  }

  const hdImageUrl = memory.hd_image_url || memory.result_image_url;
  if (!hdImageUrl) {
    return NextResponse.json({ error: "The HD memory is not ready." }, { status: 404 });
  }

  try {
    const image = await loadAsset(hdImageUrl, new URL(request.url).origin);
    return new Response(image, {
      headers: {
        "Content-Type": image.type || "image/png",
        "Content-Length": String(image.size),
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[memory-original] Could not load HD original", error);
    return NextResponse.json(
      { error: "The HD memory could not be opened." },
      { status: 500 },
    );
  }
}
