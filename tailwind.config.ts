import type { Config } from "tailwindcss";
export default {content:["./app/**/*.{ts,tsx}","./components/**/*.{ts,tsx}"],theme:{extend:{fontFamily:{sans:["var(--font-sans)","sans-serif"],display:["var(--font-display)","sans-serif"]},colors:{ink:"var(--cosmic-blue)",violet:"var(--starry-purple)",brand:{cosmic:"#0B1026",purple:"#6C4AB6",gold:"#FFD76A"}}}},plugins:[]} satisfies Config;
