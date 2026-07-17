export const MEMORY_PRICE_CENTS=299;
export const SCENES={
  "magic-forest":{name:"Magic Forest",emoji:"✦",description:"A magical forest with glowing lights and fantasy atmosphere."},
  "cozy-bedroom":{name:"Cozy Bedroom",emoji:"☾",description:"A warm room where you and your companion relax together."},
  "galaxy-adventure":{name:"Galaxy Adventure",emoji:"★",description:"A cosmic journey among stars and planets."},
  "birthday-celebration":{name:"Birthday Celebration",emoji:"♡",description:"A magical birthday party with your companion."},
  "christmas-fantasy":{name:"Christmas Fantasy",emoji:"❄",description:"Snow, lights and holiday magic."},
} as const;
export type SceneType=keyof typeof SCENES;
