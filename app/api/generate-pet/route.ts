import { NextResponse } from "next/server";
import { generatePet, GeneratePetInput } from "@/lib/pet-generation";

// Stable API boundary: the local generator can later be replaced by an OpenAI-backed adapter.
export async function POST(request:Request){
  try{
    const input=await request.json() as GeneratePetInput;
    if(!input.birthday||!input.zodiac||!input.chineseZodiac||!input.personality)return NextResponse.json({error:"Missing cosmic coordinates."},{status:400});
    return NextResponse.json(generatePet(input));
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"The stars could not be read."},{status:400})}
}
