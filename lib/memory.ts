export const MEMORY_PRODUCTS = {
  socialShare: {
    id: "socialShare",
    title: "Social Share Memory",
    priceCents: 100,
    priceLabel: "$1.00",
    purpose: "Share your Aria adventure with the people who make your world special.",
    benefits: [
      "No watermark social image",
      "Instagram 4:5 format",
      "X compatible format",
      "Share card",
    ],
    cta: "Share My Adventure $1.00",
  },
  foreverDownload: {
    id: "foreverDownload",
    title: "Forever Memory Download",
    priceCents: 299,
    priceLabel: "$2.99",
    purpose: "Keep the first chapter of your companion journey forever.",
    benefits: [
      "HD original image",
      "No watermark",
      "Download",
      "Saved forever",
    ],
    cta: "Keep My Memory $2.99",
  },
} as const;

export type MemoryProductId = keyof typeof MEMORY_PRODUCTS;

export const SCENES = {
  "starry-night": {
    name: "Starry Night",
    eyebrow: "A wish beneath the stars",
    description:
      "Follow a trail of starlight to a quiet lake where your first wish becomes part of the sky.",
    previewImage: "/assets/scenes/starry-night.webp",
    previewPosition: "center",
    generationPrompt:
      "A peaceful grassy hill beside a reflective celestial lake at night, with a grounded stone path, luminous constellations, violet nebula wisps, distant mountains, and one restrained golden meteor trail. The characters are physically present on the hill beside the lake beneath the open sky.",
  },
  "enchanted-forest": {
    name: "Enchanted Forest",
    eyebrow: "A secret path for two",
    description:
      "Wander glowing woodland paths and discover a hidden wonder meant only for the two of you.",
    previewImage: "/assets/scenes/enchanted-forest.webp",
    previewPosition: "center",
    generationPrompt:
      "A dense enchanted forest with towering ancient trees, a winding mossy path, teal bioluminescent mushrooms, warm golden fireflies, small lanterns, emerald moonlight, and subtle purple mist. The characters are exploring together on the forest path beneath the tree canopy.",
  },
  "sky-adventure": {
    name: "Sky Adventure",
    eyebrow: "Beyond the clouds",
    description:
      "Cross floating kingdoms together, carried by bright winds toward a world you have never seen.",
    previewImage: "/assets/scenes/sky-adventure.webp",
    previewPosition: "center",
    generationPrompt:
      "A bright sky kingdom of floating stone islands above sunlit clouds, graceful bridges, distant waterfalls falling into the sky, lavender trees, and translucent wind ribbons. The characters are adventuring together on a broad bridge with the floating kingdom clearly visible around them.",
  },
  "cozy-home": {
    name: "Cozy Home",
    eyebrow: "Where friendship feels like home",
    description:
      "Share a lantern-lit evening where a new friendship begins to feel warm, safe, and familiar.",
    previewImage: "/assets/scenes/cozy-home.webp",
    previewPosition: "center",
    generationPrompt:
      "A warm attic bedroom at night with a round moonlit window, soft amber lanterns, star-pattern blankets, plush cushions, books, plants, and a small indoor blanket fort. The characters are relaxing naturally together in the cozy room.",
  },
} as const;

export type SceneType = keyof typeof SCENES;
