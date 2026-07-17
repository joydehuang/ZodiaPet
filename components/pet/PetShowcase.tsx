"use client";

import { motion } from "framer-motion";
import { Gem,Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type PetShowcaseProps={petImage:string;petName:string;rarity:string;element:string;className?:string;imagePosition?:string;imageFilter?:string};
const particles=Array.from({length:16},(_,index)=>({id:index,left:(index*37+11)%94,top:(index*53+7)%88,size:2+(index%3),delay:(index%7)*.42,duration:4.5+(index%5)*.7}));

export function PetShowcase({petImage,petName,rarity,element,className,imagePosition="0% 50%",imageFilter}:PetShowcaseProps){
 const special=rarity==="Legendary"||rarity==="Celestial";const atlas=petImage.includes("cosmic-pets-atlas");
 return <motion.article initial={{opacity:0,scale:.92,y:28}} animate={{opacity:1,scale:1,y:0}} transition={{duration:.8,ease:[.22,1,.36,1]}} className={cn("relative isolate overflow-hidden rounded-[2.7rem] border border-white/15 bg-white/[.055] p-3 shadow-[0_35px_110px_rgba(11,16,38,.65)] backdrop-blur-2xl",special&&"border-[#FFD76A]/30 shadow-[0_35px_120px_rgba(108,74,182,.46)]",className)}>
   <motion.div aria-hidden className={cn("absolute left-1/2 top-[38%] -z-10 h-[74%] w-[74%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,92,246,.58)_0%,rgba(59,130,246,.2)_42%,transparent_72%)] blur-2xl",special&&"bg-[radial-gradient(circle,rgba(236,72,153,.62)_0%,rgba(99,102,241,.3)_44%,transparent_72%)]")} animate={{rotate:360,opacity:[.48,.9,.48],scale:[.92,1.08,.92]}} transition={{rotate:{duration:18,repeat:Infinity,ease:"linear"},opacity:{duration:4,repeat:Infinity,ease:"easeInOut"},scale:{duration:5,repeat:Infinity,ease:"easeInOut"}}}/>
   <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">{particles.map(p=><motion.i key={p.id} className={cn("absolute rounded-full bg-violet-100 shadow-[0_0_10px_#c4b5fd]",p.id%4===0&&"bg-cyan-100 shadow-[0_0_12px_#67e8f9]")} style={{left:`${p.left}%`,top:`${p.top}%`,width:p.size,height:p.size}} animate={{y:[12,-42],opacity:[0,.9,0],scale:[.6,1.25,.7]}} transition={{duration:p.duration,delay:p.delay,repeat:Infinity,ease:"easeInOut"}}/>)}</div>
   {special&&<motion.div aria-hidden className="absolute inset-5 -z-10 rounded-[2.2rem] border border-[#FFD76A]/20" animate={{boxShadow:["0 0 25px rgba(108,74,182,.18)","0 0 68px rgba(255,215,106,.34)","0 0 25px rgba(108,74,182,.18)"]}} transition={{duration:3,repeat:Infinity,ease:"easeInOut"}}/>}
   <div className="relative min-h-[440px] overflow-hidden rounded-[2.2rem] bg-gradient-to-b from-indigo-950/10 to-indigo-950/60 sm:min-h-[510px]">
    <motion.div className="absolute inset-0" animate={{y:[0,-8,0]}} transition={{duration:3,repeat:Infinity,ease:"easeInOut"}}>
      {atlas?<div role="img" aria-label={`${petName}, a magical ${element} companion`} className="absolute inset-0 bg-no-repeat" style={{backgroundImage:`url(${petImage})`,backgroundSize:"400% 300%",backgroundPosition:imagePosition,filter:imageFilter}}/>:<img src={petImage} alt={`${petName}, a magical ${element} companion`} style={{filter:imageFilter}} className="h-full w-full object-cover object-center drop-shadow-[0_22px_25px_rgba(8,8,35,.55)]"/>}
    </motion.div>
    <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e2b] via-transparent to-transparent"/>
   </div>
   <div className="relative z-30 mx-2 -mt-1 flex items-center justify-between rounded-[1.6rem] border border-[#FFD76A]/10 bg-[#0B1026]/90 p-5 backdrop-blur-xl"><div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#FFD76A]">{element} companion</p><h2 className="mt-1 font-display text-3xl font-bold">{petName}</h2></div><span className={cn("inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[.07] px-3 py-2 text-xs font-bold",special&&"border-[#FFD76A]/30 bg-[#FFD76A]/10 text-[#FFE9A8]")}><Gem size={13}/>{rarity}</span></div>
   <motion.span aria-hidden className="absolute right-7 top-7 z-30 text-violet-100" animate={{rotate:[0,15,0],scale:[1,1.3,1],opacity:[.55,1,.55]}} transition={{duration:2.6,repeat:Infinity}}><Sparkles size={24}/></motion.span>
 </motion.article>
}
