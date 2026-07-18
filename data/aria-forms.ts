export const ARIA_ELEMENTS = ["Fire", "Earth", "Air", "Water"] as const;

export type AriaElement = (typeof ARIA_ELEMENTS)[number];

export type AriaForm = {
  element: AriaElement;
  formName: `${AriaElement} Form`;
  zodiac: readonly string[];
  backgroundImage: string;
  description: string;
  story: string;
  symbol: string;
  accent: string;
  particle: string;
  particleGlow: string;
};

export const ARIA_FORMS: Record<AriaElement, AriaForm> = {
  Fire: {
    element: "Fire",
    formName: "Fire Form",
    zodiac: ["Aries", "Leo", "Sagittarius"],
    backgroundImage: "/assets/forms/aria-fire-bg.png",
    description: "Born from courage and cosmic fire.",
    story:
      "Aria awakened in a realm of cosmic fire, drawn to your brave and radiant energy. She followed your golden spark across the stars until it became the beginning of your bond.",
    symbol: "🔥",
    accent: "#FFD76A",
    particle: "#FFD76A",
    particleGlow: "rgba(255,121,63,.9)",
  },
  Earth: {
    element: "Earth",
    formName: "Earth Form",
    zodiac: ["Taurus", "Virgo", "Capricorn"],
    backgroundImage: "/assets/forms/aria-earth-bg.png",
    description: "Rooted in ancient crystal light.",
    story:
      "Aria rose from ancient crystal light, bonded to your grounded and protective soul. Through emerald forests and sleeping constellations, she carried your steady glow home to you.",
    symbol: "💎",
    accent: "#D7E9A6",
    particle: "#CDE99F",
    particleGlow: "rgba(136,196,103,.9)",
  },
  Air: {
    element: "Air",
    formName: "Air Form",
    zodiac: ["Gemini", "Libra", "Aquarius"],
    backgroundImage: "/assets/forms/aria-air-bg.png",
    description: "Guided by curiosity and the endless sky.",
    story:
      "Aria followed the endless sky paths, guided by your curiosity and free spirit. Every silver wind carried her closer until your two journeys met beneath the same stars.",
    symbol: "✨",
    accent: "#DDF4FF",
    particle: "#DDF4FF",
    particleGlow: "rgba(143,211,255,.9)",
  },
  Water: {
    element: "Water",
    formName: "Water Form",
    zodiac: ["Cancer", "Scorpio", "Pisces"],
    backgroundImage: "/assets/forms/aria-water-bg.png",
    description: "Shaped by dreams and moonlit intuition.",
    story:
      "Aria emerged beneath moonlit tides, shaped by your dreams and quiet intuition. She recognized the gentle light within you and crossed the cosmic sea to become your companion.",
    symbol: "🌙",
    accent: "#A8F0FF",
    particle: "#A8F0FF",
    particleGlow: "rgba(66,203,235,.9)",
  },
};

export function getAriaForm(element: AriaElement) {
  return ARIA_FORMS[element];
}
