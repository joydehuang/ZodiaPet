import { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
export function Button({className,...props}:ButtonHTMLAttributes<HTMLButtonElement>){return <button className={cn("inline-flex h-12 items-center justify-center rounded-full bg-white px-6 text-sm font-bold text-indigo-950 shadow-[0_10px_40px_rgba(139,92,246,.3)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_45px_rgba(139,92,246,.5)] disabled:opacity-50",className)} {...props}/>}
