import { NextResponse } from "next/server";
import { getMagicLinkUser } from "@/lib/persistence/magic-link";
import { getLatestCompanionForEmail } from "@/lib/persistence/repository";

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const accessToken = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : "";
  if (!accessToken) {
    return NextResponse.json({ error: "Magic link session missing." }, { status: 401 });
  }

  const user = await getMagicLinkUser(accessToken);
  if (!user) {
    return NextResponse.json({ error: "This magic link is no longer valid." }, { status: 401 });
  }
  const companion = await getLatestCompanionForEmail(user.email);
  if (!companion) {
    return NextResponse.json({ error: "No saved companion was found." }, { status: 404 });
  }
  return NextResponse.json({
    companion,
    email: user.email,
    userId: companion.user_id,
  });
}
