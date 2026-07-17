import { COMPANIONS, CompanionTemplate } from "@/data/companions";
import { getWesternZodiac } from "@/lib/zodiac";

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

function rarityFor(seed: number): CompanionRarity {
  const roll = seed % 100;
  if (roll < 48) return "Common";
  if (roll < 78) return "Rare";
  if (roll < 94) return "Epic";
  return "Legendary";
}

export function generateCompanion(input: BirthDateInput): GeneratedCompanion {
  validateBirthDate(input);
  const birthDate = `${input.year}-${String(input.month).padStart(2, "0")}-${String(
    input.day,
  ).padStart(2, "0")}`;
  const zodiac = getWesternZodiac(input.month, input.day);
  const birthdayNumber = calculateBirthdayNumber(input);
  const seed = hash(`${birthDate}|${zodiac}|${birthdayNumber}`);
  const template = COMPANIONS[(seed + birthdayNumber) % COMPANIONS.length];
  const rarity = template.key === "aria" ? "Legendary" : rarityFor(seed);
  const story = `On ${new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${birthDate}T00:00:00Z`))}, the ${zodiac} constellation sent a quiet signal across the magical worlds. ${template.name} heard it first. Guided by birthday number ${birthdayNumber}, your ${template.species.toLowerCase()} followed that light until it reached you—and the bond has remained unchanged ever since.`;

  return {
    ...template,
    id: `zc_${seed.toString(36)}`,
    birthDate,
    zodiac,
    birthdayNumber,
    rarity,
    story,
    created_at: new Date().toISOString(),
  };
}
