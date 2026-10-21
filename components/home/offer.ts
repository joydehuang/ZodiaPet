import { MEMORY_PRODUCTS } from "@/lib/memory";

/**
 * Homepage funnel for a first-time visitor.
 * Aria is created from a birthday at /discover, then the memory studio
 * at /memory/create accepts a photo. Linking straight to the studio
 * strands anyone who has not saved Aria yet.
 */
export const ARIA_MEMORY_FUNNEL = {
  startHref: "/discover",
  studioHref: "/memory/create",
  cta: "Create your Aria memory",
  priceLabel: MEMORY_PRODUCTS.foreverDownload.priceLabel,
} as const;
