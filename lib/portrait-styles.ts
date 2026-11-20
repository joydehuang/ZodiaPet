export const PORTRAIT_STYLES = [
  { id: "royal", label: "Royal", prompt: "Regal old-master oil portrait with embroidered velvet and an antique dark backdrop." },
  { id: "oil", label: "Oil Painting", prompt: "Traditional oil painting with expressive brushwork, natural color, and a muted studio backdrop." },
  { id: "renaissance", label: "Renaissance", prompt: "Renaissance painted portrait with chiaroscuro, a velvety green palette, and period costume." },
  { id: "memorial", label: "Memorial", prompt: "Quiet memorial portrait with gentle natural light and warm muted colors." },
  { id: "watercolor", label: "Watercolor", prompt: "Luminous watercolor on textured paper with soft wet-on-wet washes." },
  { id: "aria", label: "Aria Fantasy", prompt: "Celestial fantasy portrait with lavender starlight and an enchanted atmosphere. Keep the pet itself recognizable." },
] as const;

export type PortraitStyle = (typeof PORTRAIT_STYLES)[number]["id"];

export const PORTRAIT_GROOMING_PROMPT =
  "Give the pet a light, natural grooming touch-up: gently brush the fur and remove temporary surface dirt, mud, and debris, especially around the muzzle and paws. " +
  "If tear staining is visible, soften only the rusty-brown streaks below the inner corners of the eyes and gently separate any matted fur there. Blend the retouched strands into the adjacent natural coat tone without whitening the eye area. Preserve natural dark markings, eyelid shape, eye color, and gaze. " +
  "Keep its natural coat color, markings, texture, and length, as well as its facial features and expression. Do not lighten the coat, reshape the face or body, or give the pet a new haircut.";
