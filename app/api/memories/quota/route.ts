import { NextResponse } from "next/server";
import { getMemoryQuotaStatus } from "@/lib/memories/quota";

export async function GET() {
  try {
    return NextResponse.json(await getMemoryQuotaStatus(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "The early explorer quota is unavailable.",
      },
      { status: 500 },
    );
  }
}
