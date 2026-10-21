import { MEMORY_PRODUCTS } from "@/lib/memory";

/**
 * Homepage funnel for a first-time visitor.
 * The studio prepares a default Aria when this browser has none, so the
 * birthday ritual at /discover is optional and not part of this path.
 */
export const ARIA_MEMORY_FUNNEL = {
  startHref: "/memory/create",
  cta: "Create your Aria memory",
  priceLabel: MEMORY_PRODUCTS.foreverDownload.priceLabel,
} as const;
