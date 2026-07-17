export type CompanionTemplate = {
  key: "aria" | "lumi" | "nova" | "ember" | "luna" | "buddy";
  name: string;
  species: string;
  traits: [string, string, string];
  description: string;
  image: string;
  imagePosition?: string;
  imageFilter?: string;
};

export const COMPANIONS: readonly CompanionTemplate[] = [
  {
    key: "aria",
    name: "Aria",
    species: "Celestial Dragon",
    traits: ["Brave", "Creative", "Leader"],
    description:
      "Born from cosmic fire and creative energy, Aria is a brave companion who grows with your journey.",
    image: "/pets/aria/aria-transparent.png",
  },
  {
    key: "lumi",
    name: "Lumi",
    species: "Moon Rabbit",
    traits: ["Gentle", "Healing", "Imagination"],
    description:
      "Lumi carries quiet moonlight wherever she goes, bringing healing dreams and gentle courage to your story.",
    image: "/cosmic-pets-atlas.png",
    imagePosition: "100% 0%",
  },
  {
    key: "nova",
    name: "Nova",
    species: "Star Tiger",
    traits: ["Courage", "Adventure", "Energy"],
    description:
      "Nova was born where a comet crossed a wild constellation, ready to turn every new day into an adventure.",
    image: "/cosmic-pets-atlas.png",
    imagePosition: "66.666% 0%",
  },
  {
    key: "ember",
    name: "Ember",
    species: "Mystic Fox",
    traits: ["Smart", "Creative", "Curious"],
    description:
      "Ember follows the hidden paths between worlds, using curiosity and clever magic to uncover forgotten wonders.",
    image: "/cosmic-pets-atlas.png",
    imagePosition: "66.666% 100%",
    imageFilter: "sepia(.28) saturate(1.35) hue-rotate(325deg)",
  },
  {
    key: "luna",
    name: "Luna",
    species: "Dream Unicorn",
    traits: ["Dream", "Kindness", "Magic"],
    description:
      "Luna stepped out of a silver dream to protect your kindness and remind you that wonder is always close.",
    image: "/cosmic-pets-atlas.png",
    imagePosition: "66.666% 50%",
  },
  {
    key: "buddy",
    name: "Buddy",
    species: "Guardian Wolf Pup",
    traits: ["Loyal", "Protection", "Friendship"],
    description:
      "Buddy heard your heartbeat across the stars and chose it as the home he would always protect.",
    image: "/cosmic-pets-atlas.png",
    imagePosition: "66.666% 100%",
  },
] as const;
