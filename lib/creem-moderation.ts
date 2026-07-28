import { creemApiUrl } from "@/lib/creem";
import { ImageGenerationError } from "@/lib/image-generation/errors";

type ModerationResponse = {
  id?: string;
  decision?: "allow" | "flag" | "deny";
};

export async function moderateImagePrompt(
  prompt: string,
  externalId?: string,
) {
  const apiKey = process.env.CREEM_API_KEY?.trim();
  if (!apiKey) {
    throw new ImageGenerationError({
      code: "configuration_error",
      message: "Creem content moderation is not configured.",
      publicMessage:
        "The image safety check is temporarily unavailable. Please try again later.",
      retryable: false,
      status: 503,
    });
  }

  let response: Response;
  try {
    response = await fetch(`${creemApiUrl()}/v1/moderation/prompt`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        prompt,
        ...(externalId ? { external_id: externalId } : {}),
      }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
  } catch (cause) {
    throw new ImageGenerationError({
      code: "provider_unavailable",
      message: "Creem content moderation request failed.",
      publicMessage:
        "The image safety check is temporarily unavailable. Please try again.",
      retryable: true,
      status: 503,
      cause,
    });
  }

  if (!response.ok) {
    throw new ImageGenerationError({
      code: "provider_unavailable",
      message: `Creem content moderation returned HTTP ${response.status}.`,
      publicMessage:
        "The image safety check is temporarily unavailable. Please try again.",
      retryable: true,
      status: 503,
    });
  }

  const result = (await response.json().catch(() => null)) as
    | ModerationResponse
    | null;
  if (result?.decision !== "allow") {
    if (result?.decision === "flag" || result?.decision === "deny") {
      console.warn("Creem moderation blocked image generation", {
        moderationId: result.id,
        decision: result.decision,
        externalId,
      });
      throw new ImageGenerationError({
        code: "content_rejected",
        message: `Creem moderation decision: ${result.decision}.`,
        publicMessage:
          "This request could not be processed because it may violate our content policy. Please choose a different photo or scene.",
        retryable: false,
        status: 400,
      });
    }
    throw new ImageGenerationError({
      code: "provider_unavailable",
      message: "Creem content moderation returned an unexpected response.",
      publicMessage:
        "The image safety check is temporarily unavailable. Please try again.",
      retryable: true,
      status: 503,
    });
  }

  console.info("Creem moderation allowed image generation", {
    moderationId: result.id,
    externalId,
  });
  return result;
}
