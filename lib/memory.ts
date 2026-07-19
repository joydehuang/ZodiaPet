export const MEMORY_PRICE_CENTS = 499;

export const SCENES = {
  "starry-night": {
    name: "Starry Night",
    emoji: "✦",
    description: "A magical night under the stars.",
    previewClass:
      "from-indigo-950 via-violet-900/80 to-sky-900",
  },
  "enchanted-forest": {
    name: "Enchanted Forest",
    emoji: "❈",
    description: "Explore a hidden fantasy forest together.",
    previewClass:
      "from-emerald-950 via-teal-900/80 to-violet-950",
  },
  "sky-adventure": {
    name: "Sky Adventure",
    emoji: "☁",
    description: "Fly through a magical world together.",
    previewClass:
      "from-sky-500/70 via-indigo-500/70 to-violet-950",
  },
  "cozy-home": {
    name: "Cozy Home",
    emoji: "⌂",
    description: "A warm moment with your companion.",
    previewClass:
      "from-amber-900/80 via-rose-950/80 to-indigo-950",
  },
} as const;

export type SceneType = keyof typeof SCENES;
