# Image generation service

The frontend calls `/api/generate-memory` and never imports a model SDK or
selects a provider. The API calls `generateImage()`, which resolves the active
server-side adapter from `IMAGE_GENERATION_PROVIDER`.

## Current provider

`huggingface` is registered in `index.ts` and implemented by
`HuggingFaceImageProvider`. Its model and routed inference provider are
configured with `HF_IMAGE_MODEL` and `HF_INFERENCE_PROVIDER`.

## Adding OpenAI or Replicate

1. Create an adapter that implements `ImageGenerationProvider`.
2. Use `referenceImages` when the provider supports multiple native image
   inputs. The current Hugging Face adapter receives a pre-composed identity
   reference sheet while still receiving the structured references.
3. Convert the provider response into an `ImageGenerationResult` containing a
   `Blob`, provider ID, and model ID.
4. Convert provider-specific failures into `ImageGenerationError` values.
5. Register the factory in `index.ts`.
6. Set `IMAGE_GENERATION_PROVIDER=openai` or
   `IMAGE_GENERATION_PROVIDER=replicate` on the server.

Provider selection is intentionally server-only. Automatic fallback is not
performed because it can create duplicate paid requests. If fallback is added
later, it should be an explicit service-layer policy with idempotency and cost
controls.

## Public failures

Only `code`, a safe user-facing `message`, and `retryable` are returned to the
browser. Raw provider messages are logged on the server and must not be stored
in `error_message` or rendered in the UI.
