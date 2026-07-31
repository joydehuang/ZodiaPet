import { NextResponse } from "next/server";
import { getMemory } from "@/lib/memories/repository";
import { canAccessMemoryVideo } from "@/lib/memories/access";

export const dynamic = "force-dynamic";

function safeFilename(name: string) {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "zodiapet-memory";
}

export async function GET(request: Request) {
  const memoryId = new URL(request.url).searchParams.get("memoryId")?.trim();
  if (!memoryId) {
    return NextResponse.json({ error: "Memory ID is required." }, { status: 400 });
  }

  const memory = await getMemory(memoryId);
  if (
    !memory ||
    !canAccessMemoryVideo(memory) ||
    memory.video_status !== "succeeded" ||
    !memory.video_url
  ) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  const video = await fetch(memory.video_url, { cache: "no-store" });
  if (!video.ok || !video.body) {
    return NextResponse.json(
      { error: "The saved video is temporarily unavailable." },
      { status: 502 },
    );
  }

  const filename = `${safeFilename(memory.pet_name)}-memory.mp4`;
  return new Response(video.body, {
    headers: {
      "Content-Type": video.headers.get("content-type") || "video/mp4",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      ...(video.headers.get("content-length")
        ? { "Content-Length": video.headers.get("content-length")! }
        : {}),
    },
  });
}
