export const MEMORY_PRODUCTS = {
  /** Retained for previously created Creem checkouts; no longer shown in the offer UI. */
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
  videoDownload: {
    id: "videoDownload",
    title: "Cinematic Memory Video",
    priceCents: 499,
    priceLabel: "$4.99",
    purpose: "Bring your adventure to life as a five-second cinematic video.",
    benefits: [
      "Five-second AI video",
      "HD MP4 download",
      "No watermark",
      "Yours to keep",
    ],
    cta: "Generate Video $4.99",
  },
  videoSocialShare: {
    id: "videoSocialShare",
    title: "Social Video Offer",
    priceCents: 299,
    priceLabel: "$2.99",
    purpose: "Share your ZodiaPet memory and save $2 on video generation.",
    benefits: [
      "Share to unlock $2 savings",
      "Five-second AI video",
      "HD MP4 download",
      "No watermark",
    ],
    cta: "Share & Generate $2.99",
  },
} as const;

export type MemoryProductId = keyof typeof MEMORY_PRODUCTS;
export type MemoryMediaType = "photo" | "video";

export function isMemoryMediaType(value: unknown): value is MemoryMediaType {
  return value === "photo" || value === "video";
}

export function isImageProduct(product: MemoryProductId) {
  return product === "socialShare" || product === "foreverDownload";
}

export function isVideoProduct(product: MemoryProductId) {
  return product === "videoDownload" || product === "videoSocialShare";
}

export const SCENES = {
  "starry-night": {
    name: "Starry Night",
    eyebrow: "A wish beneath the stars",
    description:
      "Follow a trail of starlight to a quiet lake where your first wish becomes part of the sky.",
    previewImage: "/assets/scenes/starry-night.webp",
    previewPosition: "center",
    generationPrompt:
      "A peaceful grassy hill beside a reflective celestial lake at night, with a grounded stone path, luminous constellations, violet nebula wisps, distant mountains, and one restrained golden meteor trail. Aria hovers playfully just above the grass while the person reaches toward her and looks up at the meteor. Use a lively three-quarter camera angle rather than a front-facing character lineup.",
  },
  "enchanted-forest": {
    name: "Enchanted Forest",
    eyebrow: "A secret path for two",
    description:
      "Wander glowing woodland paths and discover a hidden wonder meant only for the two of you.",
    previewImage: "/assets/scenes/enchanted-forest.webp",
    previewPosition: "center",
    generationPrompt:
      "A dense enchanted forest with towering ancient trees, a winding mossy path, teal bioluminescent mushrooms, warm golden fireflies, small lanterns, emerald moonlight, and subtle purple mist. The person and Aria move along the winding path together; Aria bounds or glides beside the person and turns back with a playful expression. Use an energetic three-quarter view with visible motion.",
  },
  "sky-adventure": {
    name: "Sky Adventure",
    eyebrow: "Beyond the clouds",
    description:
      "Cross floating kingdoms together, carried by bright winds toward a world you have never seen.",
    previewImage: "/assets/scenes/sky-adventure.webp",
    previewPosition: "center",
    generationPrompt:
      "A bright sky kingdom of floating stone islands above sunlit clouds, distant waterfalls falling into the sky, lavender trees, and translucent wind ribbons. Aria is actively flying through the open sky with wings extended and her body in a natural airborne pose; the person flies alongside or rides securely with Aria as they sweep past the floating islands. Use a cinematic diagonal composition, dynamic perspective, wind movement, and a strong sense of height and forward motion. Do not place both characters standing still on a bridge.",
  },
  "cozy-home": {
    name: "Cozy Home",
    eyebrow: "Where friendship feels like home",
    description:
      "Share a lantern-lit evening where a new friendship begins to feel warm, safe, and familiar.",
    previewImage: "/assets/scenes/cozy-home.webp",
    previewPosition: "center",
    generationPrompt:
      "A warm attic bedroom at night with a round moonlit window, soft amber lanterns, star-pattern blankets, plush cushions, books, plants, and a small indoor blanket fort. Aria curls naturally beside the person on the cushions, rests her head close to them, or playfully nestles into the blanket fort. Use an intimate side or three-quarter angle rather than a front-facing pose.",
  },
  "birthday-celebration": {
    name: "Birthday Celebration",
    eyebrow: "A wish made together",
    description:
      "Leap through ribbons and lantern light at a magical garden party created for your happiest day.",
    previewImage: "/assets/scenes/birthday-celebration.webp",
    previewPosition: "center",
    generationPrompt:
      "An enchanted twilight birthday garden beneath a flowering tree, with glowing paper lanterns, floating silk ribbons, a small elegant flower-topped cake, warm fairy lights, and subtle sparkling confetti. Aria leaps joyfully through a floating ribbon loop while the person laughs and reaches toward her. Use energetic three-quarter poses, airborne movement, and a celebratory diagonal composition; do not arrange the characters in a static portrait.",
  },
  "winter-fantasy": {
    name: "Winter Fantasy",
    eyebrow: "Race beneath the aurora",
    description:
      "Glide across a crystal stream through snow, lanterns, and the glow of a dancing winter sky.",
    previewImage: "/assets/scenes/winter-fantasy.webp",
    previewPosition: "center",
    generationPrompt:
      "A snowy moonlit village at the edge of a crystal forest, with glowing lantern arches, gentle snowfall, a frozen stream, luminous ice crystals, and a distant aurora. Aria skims playfully just above the ice with wings open while the warmly dressed person runs or skates alongside, scarf streaming behind them. Use a low tracking camera, visible ice spray, and fast forward motion. Keep the scene winter-fantasy themed without religious symbols.",
  },
  "moonlit-ocean": {
    name: "Moonlit Ocean",
    eyebrow: "Chase the glowing tide",
    description:
      "Race along a luminous shore where every wingbeat paints starlight across the water.",
    previewImage: "/assets/scenes/moonlit-ocean.webp",
    previewPosition: "center",
    generationPrompt:
      "A luminous tropical cove at night with shallow turquoise water, a crescent moon, glowing plankton, coral arches, gentle waves, distant sea stacks, and floating pearl-like lights. Aria swoops low over the water with one wingtip making a sparkling trail while the person races through the shallows beside her. Use a sweeping low three-quarter camera angle, bright splashes, and a strong sense of speed.",
  },
  "cloud-castle": {
    name: "Cloud Castle",
    eyebrow: "Fly where legends begin",
    description:
      "Bank between floating towers and golden clouds on a flight beyond the edge of every map.",
    previewImage: "/assets/scenes/cloud-castle.webp",
    previewPosition: "center",
    generationPrompt:
      "A radiant sunrise above a vast sea of clouds, with soaring ivory castle towers on floating islands, waterfalls dissolving into mist, arched aerial gateways, and shimmering wind ribbons. Aria and the person fly together between the towers and bank sharply around a cloud arch; Aria's wings are fully extended and the person's hair and clothing stream in the wind. Use a dramatic side three-quarter view, a diagonal flight path, and expansive aerial perspective rather than a standing pose.",
  },
} as const;

export type SceneType = keyof typeof SCENES;

export function getSceneGenerationPrompt(
  scene: SceneType,
  companionName: string,
) {
  return SCENES[scene].generationPrompt.replace(/\bAria\b/g, companionName);
}
