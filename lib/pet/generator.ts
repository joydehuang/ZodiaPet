import { COMPANIONS, CompanionTemplate } from "@/data/companions";
import { ARIA_FORMS, AriaElement } from "@/data/aria-forms";
import { getWesternZodiac } from "@/lib/zodiac";
import { getZodiacElement } from "@/lib/pet/zodiac-element";

export type BirthDateInput = {
  month: number;
  day: number;
  year: number;
};

export type CompanionRarity =
  | "Common"
  | "Rare"
  | "Epic"
  | "Legendary";

export type GeneratedCompanion = CompanionTemplate & {
  id: string;
  birthDate: string;
  zodiac: string;
  birthdayNumber: number;
  rarity: CompanionRarity;
  starForm: AriaElement;
  formName: string;
  formDescription: string;
  formBackgroundImage: string;
  story: string;
  created_at: string;
};

function hash(value: string) {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

export function calculateBirthdayNumber(input: BirthDateInput) {
  let value = `${input.year}${String(input.month).padStart(2, "0")}${String(
    input.day,
  ).padStart(2, "0")}`
    .split("")
    .reduce((sum, digit) => sum + Number(digit), 0);
  while (value > 9) {
    value = String(value)
      .split("")
      .reduce((sum, digit) => sum + Number(digit), 0);
  }
  return value || 1;
}

function validateBirthDate(input: BirthDateInput) {
  const date = new Date(Date.UTC(input.year, input.month - 1, input.day));
  const valid =
    date.getUTCFullYear() === input.year &&
    date.getUTCMonth() === input.month - 1 &&
    date.getUTCDate() === input.day &&
    input.year >= 1920 &&
    date <= new Date();
  if (!valid) throw new Error("Enter a valid birthday.");
}

export function createCompanionStory(
  companion: Pick<CompanionTemplate, "name" | "traits"> & {
    starForm?: AriaElement;
  },
) {
  if (companion.name === "Aria" && companion.starForm) {
    return ARIA_FORMS[companion.starForm].story;
  }
  const guidingLight = companion.traits[1].toLowerCase();
  return `The stars noticed the light of ${guidingLight} within you long before you arrived here. ${companion.name} followed that hidden glow across enchanted skies and sleeping worlds, always knowing it would lead to you. The moment your paths crossed, ${companion.name} chose you—and your journey together began.`;
}

/**
 * Visitors who skip the birthday ritual still need a real Aria.
 * Fire Form matches the golden star-dragon artwork and the brand's
 * cosmic-fire identity. Aries is the zodiac anchor so later loads keep
 * Fire Form: companion normalization derives the element from zodiac.
 * The id is per visitor. A shared pet id would let one email restore
 * reassign every memory stored under that id.
 */
export const DEFAULT_ARIA_STAR_FORM: AriaElement = "Fire";
export const DEFAULT_ARIA_ZODIAC = "Aries";

export function createDefaultAriaCompanion(
  id = `zc_${crypto.randomUUID().replace(/-/g, "")}`,
): GeneratedCompanion {
  const aria = COMPANIONS.find((template) => template.key === "aria");
  if (!aria) throw new Error("Aria's identity is missing.");
  const affinity = getZodiacElement(DEFAULT_ARIA_ZODIAC);
  if (affinity.element !== DEFAULT_ARIA_STAR_FORM) {
    throw new Error("Default Aria star form does not match its zodiac.");
  }
  return {
    ...aria,
    id,
    birthDate: "",
    zodiac: affinity.zodiac,
    birthdayNumber: 1,
    rarity: "Legendary",
    starForm: affinity.element,
    formName: affinity.ariaForm.formName,
    formDescription: affinity.ariaForm.description,
    formBackgroundImage: affinity.ariaForm.backgroundImage,
    story: createCompanionStory({
      ...aria,
      starForm: affinity.element,
    }),
    created_at: new Date().toISOString(),
  };
}

export function generateCompanion(input: BirthDateInput): GeneratedCompanion {
  validateBirthDate(input);
  const birthDate = `${input.year}-${String(input.month).padStart(2, "0")}-${String(
    input.day,
  ).padStart(2, "0")}`;
  const zodiac = getWesternZodiac(input.month, input.day);
  const birthdayNumber = calculateBirthdayNumber(input);
  const seed = hash(`${birthDate}|${zodiac}|${birthdayNumber}`);
  const template = COMPANIONS.find((companion) => companion.key === "aria");
  if (!template) throw new Error("Aria's identity is missing.");
  const rarity = "Legendary";
  const affinity = getZodiacElement(zodiac);
  const story = createCompanionStory({
    ...template,
    starForm: affinity.element,
  });

  return {
    ...template,
    id: `zc_${seed.toString(36)}`,
    birthDate,
    zodiac,
    birthdayNumber,
    rarity,
    starForm: affinity.element,
    formName: affinity.ariaForm.formName,
    formDescription: affinity.ariaForm.description,
    formBackgroundImage: affinity.ariaForm.backgroundImage,
    story,
    created_at: new Date().toISOString(),
  };
}

export function normalizeMvpCompanion(
  companion: GeneratedCompanion,
): GeneratedCompanion {
  const aria = COMPANIONS.find((template) => template.key === "aria");
  if (!aria) return companion;
  const affinity = getZodiacElement(companion.zodiac);
  if (
    companion.key === "aria" &&
    companion.starForm === affinity.element &&
    companion.formName === affinity.ariaForm.formName &&
    companion.formBackgroundImage === affinity.ariaForm.backgroundImage
  ) {
    return companion;
  }
  return {
    ...aria,
    id: companion.id,
    birthDate: companion.birthDate,
    zodiac: companion.zodiac,
    birthdayNumber: companion.birthdayNumber,
    rarity: "Legendary",
    starForm: affinity.element,
    formName: affinity.ariaForm.formName,
    formDescription: affinity.ariaForm.description,
    formBackgroundImage: affinity.ariaForm.backgroundImage,
    story: createCompanionStory({
      ...aria,
      starForm: affinity.element,
    }),
    created_at: companion.created_at,
  };
}

export function restoreAriaCompanion(input: {
  id: string;
  zodiac: string;
  form: string;
  created_at?: string;
}): GeneratedCompanion {
  const aria = COMPANIONS.find((template) => template.key === "aria");
  if (!aria) throw new Error("Aria's identity is missing.");
  const affinity = getZodiacElement(input.zodiac);
  return {
    ...aria,
    id: input.id,
    birthDate: "",
    zodiac: input.zodiac,
    birthdayNumber: 1,
    rarity: "Legendary",
    starForm: affinity.element,
    formName: affinity.ariaForm.formName,
    formDescription: affinity.ariaForm.description,
    formBackgroundImage: affinity.ariaForm.backgroundImage,
    story: affinity.ariaForm.story,
    created_at: input.created_at || new Date().toISOString(),
  };
}
