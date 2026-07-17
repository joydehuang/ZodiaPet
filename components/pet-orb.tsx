"use client";

import { motion } from "framer-motion";
import { ChineseZodiac, PETS } from "@/lib/zodiac";
import { cn } from "@/lib/utils";

const order:ChineseZodiac[]=["Rat","Ox","Tiger","Rabbit","Dragon","Snake","Horse","Goat","Monkey","Rooster","Dog","Pig"];

export function PetOrb({animal,className,large=false}:{animal:ChineseZodiac;className?:string;large?:boolean}){
  const pet=PETS[animal];
  const index=order.indexOf(animal);
  const x=(index%4)*100/3;
  const y=Math.floor(index/4)*50;

  return <motion.div
    initial={{opacity:0,scale:.92,y:12}}
    whileInView={{opacity:1,scale:1,y:0}}
    viewport={{once:true}}
    transition={{duration:.55}}
    className={cn("relative aspect-square overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br",pet.colors,className)}
  >
    <div
      aria-label={`${pet.species} illustration`}
      role="img"
      className="absolute inset-0 scale-[1.03] bg-no-repeat"
      style={{
        backgroundImage:"url(/cosmic-pets-atlas.png)",
        backgroundSize:"400% 300%",
        backgroundPosition:`${x}% ${y}%`,
      }}
    />
    <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/25 to-transparent"/>
    <span className={cn("absolute left-5 top-4 text-white/70",large?"text-2xl":"text-lg")}>✦</span>
  </motion.div>;
}
