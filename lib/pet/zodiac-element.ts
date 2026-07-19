import {
  ARIA_FORMS,
  AriaElement,
  AriaForm,
} from "@/data/aria-forms";

export const WESTERN_ZODIAC_SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;

export type WesternZodiacSign = (typeof WESTERN_ZODIAC_SIGNS)[number];

const ZODIAC_ELEMENTS: Record<WesternZodiacSign, AriaElement> = {
  Aries: "Fire",
  Leo: "Fire",
  Sagittarius: "Fire",
  Taurus: "Earth",
  Virgo: "Earth",
  Capricorn: "Earth",
  Gemini: "Air",
  Libra: "Air",
  Aquarius: "Air",
  Cancer: "Water",
  Scorpio: "Water",
  Pisces: "Water",
};

export type ZodiacElementResult = {
  zodiac: WesternZodiacSign;
  element: AriaElement;
  ariaForm: AriaForm;
};

function isWesternZodiacSign(value: string): value is WesternZodiacSign {
  return WESTERN_ZODIAC_SIGNS.some((sign) => sign === value);
}

export function getZodiacElement(zodiac: string): ZodiacElementResult {
  const normalized: WesternZodiacSign = isWesternZodiacSign(zodiac)
    ? zodiac
    : "Aquarius";
  const element = ZODIAC_ELEMENTS[normalized];
  return {
    zodiac: normalized,
    element,
    ariaForm: ARIA_FORMS[element],
  };
}
