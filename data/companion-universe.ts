import { COMPANIONS, CompanionTemplate } from "@/data/companions";

export type CompanionUniverseStatus =
  | "owned"
  | "future"
  | "locked"
  | "secret";

export type CompanionUniverseEntry = Pick<
  CompanionTemplate,
  | "key"
  | "name"
  | "species"
  | "traits"
  | "image"
  | "imagePosition"
  | "imageFilter"
> & {
  status: CompanionUniverseStatus;
};

const SHOWCASE_KEYS = ["aria", "lumi", "nova", "luna", "buddy"] as const;

export const COMPANION_UNIVERSE: readonly CompanionUniverseEntry[] =
  SHOWCASE_KEYS.map((key) => {
    const companion = COMPANIONS.find((entry) => entry.key === key);
    if (!companion) throw new Error(`Missing companion universe entry: ${key}`);
    return {
      ...companion,
      status: key === "aria" ? "owned" : "future",
    };
  });

export const SECRET_COMPANION = {
  name: "???",
  image: null,
  status: "secret",
} as const satisfies {
  name: string;
  image: null;
  status: CompanionUniverseStatus;
};
