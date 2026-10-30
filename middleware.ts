import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// "/beads" has no trailing slash, so relative assets would resolve at the
// site root. Send that URL to "/beads/", which the rewrite serves as the page.
export function middleware(request: NextRequest) {
  const pathname = new URL(request.url).pathname;
  if (pathname === "/beads") {
    return NextResponse.redirect(new URL("/beads/", request.url), 308);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/beads"],
};
