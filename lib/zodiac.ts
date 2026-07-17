export type ChineseZodiac = keyof typeof PETS;

export const PETS = {
  Rat:{species:"Moon Mouse",emoji:"🐭",colors:"from-sky-400 to-violet-500",names:["Mochi","Lumi","Nova"],skills:["Moonlight Compass","Dream Guardian"]},
  Ox:{species:"Forest Guardian Calf",emoji:"🐮",colors:"from-emerald-400 to-cyan-600",names:["Moss","Bramble","Clover"],skills:["Ancient Shield","Nature's Embrace"]},
  Tiger:{species:"Cosmic Tiger Cub",emoji:"🐯",colors:"from-orange-400 to-fuchsia-500",names:["Comet","Sol","Blaze"],skills:["Star Pounce","Courage Spark"]},
  Rabbit:{species:"Moon Bunny",emoji:"🐰",colors:"from-pink-300 to-indigo-500",names:["Luna","Pearl","Mimi"],skills:["Dream Hop","Gentle Aura"]},
  Dragon:{species:"Celestial Baby Dragon",emoji:"🐲",colors:"from-violet-400 to-blue-600",names:["Astra","Ember","Orion"],skills:["Starlight Breath","Cosmic Courage"]},
  Snake:{species:"Mystic Serpent",emoji:"🐍",colors:"from-teal-300 to-violet-600",names:["Sage","Echo","Iris"],skills:["Future Sight","Mystic Veil"]},
  Horse:{species:"Cloud Pony",emoji:"🐴",colors:"from-cyan-200 to-blue-500",names:["Skye","Zephyr","Dawn"],skills:["Cloud Gallop","Wind Whisper"]},
  Goat:{species:"Dream Lamb",emoji:"🐑",colors:"from-fuchsia-200 to-violet-500",names:["Puff","Willow","Dottie"],skills:["Sweet Dreams","Calming Glow"]},
  Monkey:{species:"Magic Monkey",emoji:"🐵",colors:"from-amber-300 to-purple-500",names:["Pip","Jinx","Kiko"],skills:["Lucky Trick","Joy Burst"]},
  Rooster:{species:"Sun Phoenix",emoji:"🐣",colors:"from-yellow-300 to-rose-600",names:["Sunny","Flare","Aurora"],skills:["Dawn Song","Solar Feather"]},
  Dog:{species:"Guardian Puppy",emoji:"🐶",colors:"from-blue-300 to-violet-600",names:["Cosmo","Scout","Buddy"],skills:["Loyal Shield","Heart Beacon"]},
  Pig:{species:"Lucky Piglet",emoji:"🐷",colors:"from-pink-300 to-amber-400",names:["Peach","Poppy","Bean"],skills:["Lucky Charm","Golden Snuffle"]}
} as const;

export const personalities = ["Calm & Dreamy","Brave & Adventurous","Kind & Caring","Creative & Curious"] as const;
export function getWesternZodiac(month:number, day:number) {
  const ends=[19,18,20,19,20,20,22,22,22,22,21,21];
  const signs=["Capricorn","Aquarius","Pisces","Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius"];
  return day > ends[month-1] ? signs[month] ?? signs[0] : signs[month-1];
}
export function getChineseZodiac(year:number):ChineseZodiac {
  const animals=(Object.keys(PETS)) as ChineseZodiac[];
  return animals[((year-4)%12+12)%12];
}
