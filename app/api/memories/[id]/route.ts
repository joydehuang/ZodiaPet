import { NextResponse } from "next/server";import { getMemory } from "@/lib/memories/repository";
export async function GET(_:Request,{params}:{params:{id:string}}){const memory=await getMemory(params.id);return memory?NextResponse.json(memory):NextResponse.json({error:"Memory not found."},{status:404})}
