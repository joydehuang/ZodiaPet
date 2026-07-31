import { NextResponse } from "next/server";
import { moderateImagePrompt } from "@/lib/creem-moderation";
import { getSceneGenerationPrompt, SCENES } from "@/lib/memory";
import { getMemory, updateMemory } from "@/lib/memories/repository";
import { loadAsset, saveAsset } from "@/lib/memories/storage";
import { toPublicAiMemory } from "@/lib/memories/types";
import {
  createVolcengineVideoTask,
  getVolcengineVideoTask,
  VideoGenerationError,
} from "@/lib/video-generation/volcengine";
import { canAccessMemoryVideo } from "@/lib/memories/access";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function videoPrompt(memory: {
  pet_name: string;
  scene: keyof typeof SCENES;
}) {
  const scene = SCENES[memory.scene];
  return [
    `Animate this exact magical memory of the person and ${memory.pet_name}.`,
    `Scene: ${scene.name}. ${getSceneGenerationPrompt(memory.scene, memory.pet_name)}`,
    "Preserve the person's face and the companion's exact identity, colors, markings, wings, necklace, and proportions from the first frame.",
    "Use gentle natural character motion, breathing, blinking, cloth and hair movement, atmospheric particles, and a slow cinematic camera move.",
    "Keep one person and one companion only. Do not add, remove, duplicate, transform, or replace characters.",
    "Maintain the first frame's art direction and composition. No cuts, text, captions, logos, or watermark.",
  ].join(" ");
}

async function publicFirstFrame(url: string, origin: string) {
  if (/^https?:\/\//.test(url)) return url;
  const image = await loadAsset(url, origin);
  const encoded = Buffer.from(await image.arrayBuffer()).toString("base64");
  return `data:${image.type || "image/png"};base64,${encoded}`;
}

function errorResponse(error: unknown) {
  if (error instanceof VideoGenerationError) {
    return NextResponse.json(
      { error: error.publicMessage },
      { status: error.status },
    );
  }
  console.error("Video generation failed", error);
  return NextResponse.json(
    { error: "The video studio is temporarily unavailable." },
    { status: 503 },
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { memoryId?: unknown };
    const memoryId =
      typeof body.memoryId === "string" ? body.memoryId.trim() : "";
    if (!memoryId) {
      return NextResponse.json({ error: "Memory ID is required." }, { status: 400 });
    }

    const memory = await getMemory(memoryId);
    if (!memory || memory.status !== "completed") {
      return NextResponse.json({ error: "Completed Memory not found." }, { status: 404 });
    }
    if (!canAccessMemoryVideo(memory)) {
      return NextResponse.json(
        { error: "Please unlock Memory Video before generating it." },
        { status: 402 },
      );
    }
    if (memory.video_status === "succeeded" && memory.video_url) {
      return NextResponse.json(toPublicAiMemory(memory));
    }
    if (
      (memory.video_status === "queued" || memory.video_status === "running") &&
      memory.video_task_id
    ) {
      return NextResponse.json(toPublicAiMemory(memory), { status: 202 });
    }

    const prompt = videoPrompt(memory);
    await moderateImagePrompt(prompt, `memory_video_${memoryId}`);
    // Always animate the private clean original. The public preview carries a
    // repeated website watermark and must never be used as a model input.
    const imageUrl =
      memory.hd_image_url || memory.result_image_url || memory.preview_image_url;
    if (!imageUrl) {
      return NextResponse.json({ error: "Memory image is missing." }, { status: 409 });
    }

    const taskId = await createVolcengineVideoTask({
      prompt,
      imageUrl: await publicFirstFrame(imageUrl, new URL(request.url).origin),
    });
    const updated = await updateMemory(memoryId, {
      video_status: "queued",
      video_task_id: taskId,
      video_url: null,
      video_error_message: null,
    });
    return NextResponse.json(toPublicAiMemory(updated), { status: 202 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(request: Request) {
  try {
    const memoryId = new URL(request.url).searchParams.get("memoryId")?.trim();
    if (!memoryId) {
      return NextResponse.json({ error: "Memory ID is required." }, { status: 400 });
    }
    const memory = await getMemory(memoryId);
    if (!memory) {
      return NextResponse.json({ error: "Memory not found." }, { status: 404 });
    }
    if (!canAccessMemoryVideo(memory)) {
      return NextResponse.json(
        { error: "Please unlock Memory Video before viewing it." },
        { status: 402 },
      );
    }
    if (
      !memory.video_task_id ||
      memory.video_status === "succeeded" ||
      memory.video_status === "failed"
    ) {
      return NextResponse.json(toPublicAiMemory(memory));
    }

    const task = await getVolcengineVideoTask(memory.video_task_id);
    if (task.status === "succeeded") {
      if (!task.videoUrl) {
        throw new VideoGenerationError(
          "Succeeded Ark task has no video URL.",
          "The video studio returned an incomplete video.",
        );
      }
      const videoResponse = await fetch(task.videoUrl);
      if (!videoResponse.ok) {
        throw new VideoGenerationError(
          "Could not download the completed Ark video.",
          "The completed video could not be saved. Please try again.",
        );
      }
      const video = await videoResponse.blob();
      const videoUrl = await saveAsset("memory-videos", video, `${memoryId}.mp4`);
      const updated = await updateMemory(memoryId, {
        video_status: "succeeded",
        video_url: videoUrl,
        video_error_message: null,
      });
      return NextResponse.json(toPublicAiMemory(updated));
    }
    if (task.status === "failed") {
      const updated = await updateMemory(memoryId, {
        video_status: "failed",
        video_error_message: task.error || "Video generation failed.",
      });
      return NextResponse.json(toPublicAiMemory(updated));
    }

    const updated = await updateMemory(memoryId, {
      video_status: task.status,
    });
    return NextResponse.json(toPublicAiMemory(updated), { status: 202 });
  } catch (error) {
    return errorResponse(error);
  }
}
