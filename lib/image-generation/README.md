# Image generation service

The UI calls ZodiaPet's `/api/generate-memory` route and never imports a model
SDK, selects a provider, or sends a provider API key. The server-side flow is:

`MemoryGeneratorService -> ImageGenerationService -> ImageProvider`

## Contract

`ImageGenerationService.generate()` receives:

- `user_image`
- `companion_reference_image`
- `scene`
- `format` (`instagramPortrait` by default)
- the server-built identity-lock prompt

It returns a provider-neutral `generated_memory_image` blob plus internal
provider/model metadata for server logging.

The provider is asked for the closest supported portrait size. ZodiaPet then
normalizes the one returned image locally to the exact selected social format.
The default HD original and its preview derivative are both 1080x1350 (4:5).
Ratio differences are filled with a blurred background layer while the full
foreground is contained, so the person's face and Aria are never cropped.

## Current provider: Volcengine Ark Seedream

`VolcengineSeedreamProvider` sends the user portrait and companion reference to
Volcengine Ark as ordered Base64 image inputs. The selected memory scene is
enforced by the server-built prompt. Aria's Cosmic Form is identity metadata
and a subtle aura treatment; it is never supplied as an environment reference.
Seedream returns one image, which is converted to a Blob and persisted by
ZodiaPet immediately.

```env
IMAGE_GENERATION_PROVIDER=volcengine
VOLCENGINE_ARK_API_KEY=...
VOLCENGINE_IMAGE_MODEL=doubao-seedream-4-5-251128
VOLCENGINE_IMAGE_SIZE=1760x2200
VOLCENGINE_IMAGE_WATERMARK=false
```

Provider credentials are server-only. They must never use a `NEXT_PUBLIC_`
prefix.

## Optional provider: OpenAI Images API

`OpenAIImageProvider` sends the user photo and companion reference image to the
Image Edits endpoint as ordered `image[]` references. The default model is
`gpt-image-2`; configure it with:

```env
IMAGE_GENERATION_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_IMAGE_MODEL=gpt-image-2
OPENAI_IMAGE_QUALITY=medium
OPENAI_IMAGE_SIZE=1024x1536
```

## Future providers

`replicate` and `huggingface` are valid provider IDs. Hugging Face remains an
available adapter; Replicate is an unregistered extension point until its
adapter is implemented. OpenAI remains selectable with
`IMAGE_GENERATION_PROVIDER=openai`.

To add a provider:

1. Implement `ImageProvider`.
2. Convert the provider response to `generated_memory_image`.
3. Normalize provider failures to `ImageGenerationError`.
4. Register the factory in `index.ts`.
5. Select it with `IMAGE_GENERATION_PROVIDER`.

Automatic fallback is intentionally disabled because it could submit duplicate
paid image requests. Any future fallback policy should include idempotency and
explicit cost controls.
