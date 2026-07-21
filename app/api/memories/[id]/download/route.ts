import { NextResponse } from "next/server";
import { getMemory } from "@/lib/memories/repository";
import { loadAsset } from "@/lib/memories/storage";
import { canAccessMemoryOriginal } from "@/lib/memories/access";

function extensionFor(contentType: string) {
  if (contentType.includes("jpeg")) return "jpg";
  if (contentType.includes("webp")) return "webp";
  return "png";
}

function safeFilename(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "-").replace(/-+/g, "-");
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } },
) {
  const memory = await getMemory(params.id);
  if (!memory || memory.status !== "completed") {
    return NextResponse.json(
      { error: "The HD memory is not ready yet." },
      { status: 404 },
    );
  }
  if (!canAccessMemoryOriginal(memory)) {
    return NextResponse.json(
      { error: "Unlock this memory to download the HD original." },
      { status: 402 },
    );
  }

  const hdImageUrl = memory.hd_image_url || memory.result_image_url;
  if (!hdImageUrl) {
    return NextResponse.json(
      { error: "The HD memory is not ready yet." },
      { status: 404 },
    );
  }

  try {
    const image = await loadAsset(
      hdImageUrl,
      new URL(request.url).origin,
    );
    const contentType = image.type || "image/png";
    const filename = `zodiapet-${safeFilename(memory.pet_name)}-${memory.id}.${extensionFor(contentType)}`;

    return new Response(image, {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(image.size),
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[memory-download] Could not load original image", error);
    return NextResponse.json(
      { error: "The HD memory could not be downloaded." },
      { status: 500 },
    );
  }
}
