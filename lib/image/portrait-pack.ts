import { ImageGenerationService, getImageProvider } from "@/lib/image-generation";
import { PORTRAIT_PRODUCTS, type PortraitProduct } from "@/lib/portrait-products";
import { createPortraitPrint } from "./portrait-print";
import { PORTRAIT_GROOMING_PROMPT, PORTRAIT_STYLES, type PortraitStyle } from "@/lib/portrait-styles";

const generation = new ImageGenerationService(() => getImageProvider("volcengine"));

const compositions = [
  "A formal chest-up portrait, facing the viewer, symmetrically composed.",
  "A three-quarter portrait, head turned slightly, with soft side lighting.",
  "A wider seated portrait, with visible paws and a softly detailed backdrop.",
] as const;

export async function generatePortraitPack(input: {
  photo: Blob;
  orderId: string;
  product: PortraitProduct;
  style: PortraitStyle;
}) {
  const product = PORTRAIT_PRODUCTS[input.product];
  const style = PORTRAIT_STYLES.find((entry) => entry.id === input.style);
  if (!style) throw new Error("Unknown portrait style.");
  const generated = await Promise.allSettled(compositions.slice(0, product.imageCount).map(async (composition, index) => {
    const result = await generation.generate({
      user_image: input.photo,
      companion_reference_image: input.photo,
      source_image: input.photo,
      scene: input.style,
      format: "instagramPortrait",
      external_id: `${input.orderId}-${index + 1}`,
      prompt: [
        "Create one portrait of the real pet in the reference photo. Preserve its species, recognizable face, coat markings, and eye color.",
        PORTRAIT_GROOMING_PROMPT,
        style.prompt,
        composition,
        "Do not add another animal, humans, text, watermarks, or a frame.",
      ].join(" "),
    });
    return result.generated_memory_image;
  }));
  const originals = await Promise.all(generated.map(async (result) => {
    if (result.status === "rejected") throw result.reason;
    return { original: result.value, bytes: Buffer.from(await result.value.arrayBuffer()) };
  }));
  if (originals.some(({ bytes }, index) => originals.slice(0, index).some((previous) => previous.bytes.equals(bytes)))) {
    throw new Error("The provider returned a duplicate portrait.");
  }
  return Promise.all(originals.map(async ({ original, bytes }) => ({
    original,
    print: product.print ? await createPortraitPrint(bytes) : null,
  })));
}
