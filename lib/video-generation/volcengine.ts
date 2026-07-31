const ARK_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3";

export type VideoTaskStatus = "queued" | "running" | "succeeded" | "failed";

type ArkTaskResponse = {
  id?: string;
  status?: VideoTaskStatus;
  content?: { video_url?: string };
  error?: { code?: string; message?: string };
};

export class VideoGenerationError extends Error {
  constructor(
    message: string,
    readonly publicMessage: string,
    readonly status = 502,
  ) {
    super(message);
    this.name = "VideoGenerationError";
  }
}

function configuration() {
  const apiKey = process.env.VOLCENGINE_VIDEO_API_KEY?.trim();
  if (!apiKey) {
    throw new VideoGenerationError(
      "VOLCENGINE_VIDEO_API_KEY is missing.",
      "The video studio is not configured yet.",
      503,
    );
  }
  return {
    apiKey,
    model:
      process.env.VOLCENGINE_VIDEO_MODEL?.trim() ||
      "doubao-seedance-1-5-pro-251215",
  };
}

async function arkRequest(path: string, init?: RequestInit) {
  const { apiKey } = configuration();
  const response = await fetch(`${ARK_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as ArkTaskResponse | null;
  if (!response.ok) {
    throw new VideoGenerationError(
      body?.error?.message || `Ark video API returned HTTP ${response.status}.`,
      response.status === 429
        ? "The video studio is busy. Please wait a moment and try again."
        : "The video could not be created. Please try again.",
      response.status === 429 ? 429 : 502,
    );
  }
  if (!body) {
    throw new VideoGenerationError(
      "Ark video API returned an empty response.",
      "The video studio returned an incomplete response.",
    );
  }
  return body;
}

export async function createVolcengineVideoTask(input: {
  prompt: string;
  imageUrl: string;
}) {
  const { model } = configuration();
  const body = await arkRequest("/contents/generations/tasks", {
    method: "POST",
    body: JSON.stringify({
      model,
      content: [
        {
          type: "text",
          text: `${input.prompt} --ratio adaptive --dur 5 --resolution 720p --watermark false`,
        },
        {
          type: "image_url",
          image_url: { url: input.imageUrl },
          role: "first_frame",
        },
      ],
    }),
  });
  if (!body.id) {
    throw new VideoGenerationError(
      "Ark video API did not return a task ID.",
      "The video studio could not start this task.",
    );
  }
  return body.id;
}

export async function getVolcengineVideoTask(taskId: string) {
  const body = await arkRequest(
    `/contents/generations/tasks/${encodeURIComponent(taskId)}`,
  );
  if (!body.status) {
    throw new VideoGenerationError(
      "Ark video task response is missing status.",
      "The video studio returned an incomplete task status.",
    );
  }
  return {
    status: body.status,
    videoUrl: body.content?.video_url || null,
    error: body.error?.message || null,
  };
}
