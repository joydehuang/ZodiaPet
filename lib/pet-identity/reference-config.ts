import { ChineseZodiac } from "@/lib/zodiac";

export const PET_REFERENCE_APPEARANCE: Record<
  ChineseZodiac,
  {
    color: string;
    eyes: string;
    accessory: string;
    aura: string;
    feature: string;
  }
> = {
  Rat: {
    color: "Moonlit silver-blue fur",
    eyes: "Sapphire blue",
    accessory: "Indigo star cloak with a crescent moon brooch",
    aura: "Soft silver starlight",
    feature: "Oversized round ears and a long star-tipped tail",
  },
  Ox: {
    color: "Cream and warm chestnut fur",
    eyes: "Emerald green",
    accessory: "Forest leaf mantle with a green gemstone pendant",
    aura: "Golden woodland motes",
    feature: "Polished curled golden horns",
  },
  Tiger: {
    color: "Cosmic violet fur with dark constellation stripes",
    eyes: "Violet amethyst",
    accessory: "Indigo celestial collar with a gold star charm",
    aura: "Purple nebula light",
    feature: "White muzzle and luminous forehead star",
  },
  Rabbit: {
    color: "Pearl white fur with lavender inner ears",
    eyes: "Deep violet",
    accessory: "Indigo celestial cape with a gold star clasp",
    aura: "Moon dust and tiny stars",
    feature: "Crescent moon forehead mark and starry ears",
  },
  Dragon: {
    color: "Royal blue and violet scales",
    eyes: "Violet amethyst",
    accessory: "Blue crystal circlet and diamond chest gem",
    aura: "Deep purple nebula glow",
    feature: "Crystal horns and translucent violet wings",
  },
  Snake: {
    color: "Azure blue and pearl white jeweled scales",
    eyes: "Deep sapphire",
    accessory: "Golden celestial circlet with blue gemstones",
    aura: "Blue starlight",
    feature: "Elegant fin-like ears and a curled serpent body",
  },
  Horse: {
    color: "Pearl white coat with a lavender nebula mane",
    eyes: "Sapphire blue",
    accessory: "Gold and violet celestial pendant",
    aura: "Lavender stardust",
    feature: "Cloud-soft curled mane and tail",
  },
  Goat: {
    color: "Pearl white fleece with lavender shadows",
    eyes: "Sapphire blue",
    accessory: "Indigo and gold moon collar",
    aura: "Gentle moonlight",
    feature: "Cloud-curled fleece and soft lamb ears",
  },
  Monkey: {
    color: "Charcoal brown fur with violet highlights",
    eyes: "Sapphire blue",
    accessory: "Indigo moon cape with a gold forehead circlet",
    aura: "Playful violet starlight",
    feature: "Spiral nebula tail",
  },
  Rooster: {
    color: "Golden orange feathers with pink-violet flame tips",
    eyes: "Violet amethyst",
    accessory: "Gold star medallion",
    aura: "Warm ember particles",
    feature: "Flaming phoenix crest and sweeping fire tail",
  },
  Dog: {
    color: "Starlight blue-gray and pearl white fur",
    eyes: "Ocean blue",
    accessory: "Indigo celestial cape with a gold star clasp",
    aura: "Protective blue starlight",
    feature: "Soft floppy ears and a white muzzle",
  },
  Pig: {
    color: "Blush pink skin with pearl highlights",
    eyes: "Deep violet",
    accessory: "Navy and gold lucky satchel with a celestial necklace",
    aura: "Tiny golden lucky sparks",
    feature: "Heart-shaped snout and curled tail",
  },
};
