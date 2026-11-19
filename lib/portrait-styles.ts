export const PORTRAIT_STYLES = [
  { id: "royal", label: "Royal", prompt: "Regal old-master oil portrait with embroidered velvet and an antique dark backdrop." },
  { id: "oil", label: "Oil Painting", prompt: "Traditional oil painting with expressive brushwork, natural color, and a muted studio backdrop." },
  { id: "renaissance", label: "Renaissance", prompt: "Renaissance painted portrait with chiaroscuro, a velvety green palette, and period costume." },
  { id: "memorial", label: "Memorial", prompt: "Quiet memorial portrait with gentle natural light and warm muted colors." },
  { id: "watercolor", label: "Watercolor", prompt: "Luminous watercolor on textured paper with soft wet-on-wet washes." },
  { id: "aria", label: "Aria Fantasy", prompt: "Celestial fantasy portrait with lavender starlight and an enchanted atmosphere. Keep the pet itself recognizable." },
] as const;

export type PortraitStyle = (typeof PORTRAIT_STYLES)[number]["id"];
