import { NextRequest, NextResponse } from "next/server";
import { portraitCreditsEnabled, PortraitCreditsError, readPortraitBalance } from "@/lib/portrait-credit-ledger";
import { ensurePortraitWallet, portraitCreditUser, PORTRAIT_SESSION_COOKIE, sendPortraitSignIn } from "@/lib/portrait-credit-session";

export const dynamic = "force-dynamic";

function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: NextRequest) {
  if (!portraitCreditsEnabled()) return json({ error: "Credits are disabled." }, 503);
  try {
    const user = await portraitCreditUser(request.cookies.get(PORTRAIT_SESSION_COOKIE)?.value);
    if (!user) return json({ signedIn: false });
    const wallet = await ensurePortraitWallet(user);
    return json({ signedIn: true, balance: await readPortraitBalance(wallet.accountId) });
  } catch {
    return json({ error: "Could not read your credits. Please try again." }, 502);
  }
}

export async function POST(request: NextRequest) {
  if (!portraitCreditsEnabled()) return json({ error: "Credits are disabled." }, 503);
  try {
    const input = await request.json().catch(() => null) as { email?: unknown; token?: unknown } | null;
    if (typeof input?.token === "string" && input.token.length <= 3800) {
      const user = await portraitCreditUser(input.token);
      if (!user) return json({ error: "Sign-in expired. Request another link." }, 401);
      const response = json({ signedIn: true });
      response.cookies.set(PORTRAIT_SESSION_COOKIE, input.token, {
        httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax", path: "/", maxAge: 3600,
      });
      return response;
    }
    const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
    if (email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return json({ error: "Enter a valid email address." }, 400);
    await sendPortraitSignIn(email);
    return json({ sent: true });
  } catch (error) {
    return error instanceof PortraitCreditsError
      ? json({ error: error.message }, error.status)
      : json({ error: "Sign-in is temporarily unavailable." }, 502);
  }
}
