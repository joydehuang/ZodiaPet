import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// "/beads", "/id-photo", "/resume", and "/invite" have no trailing slash, so
// relative assets would resolve at the site root. Send those URLs to the
// slashed form, which the rewrite serves as the page.
export function middleware(request: NextRequest) {
  const pathname = new URL(request.url).pathname;
  if (pathname === "/beads") {
    return NextResponse.redirect(new URL("/beads/", request.url), 308);
  }
  if (pathname === "/id-photo") {
    return NextResponse.redirect(new URL("/id-photo/", request.url), 308);
  }
  if (pathname === "/resume") {
    return NextResponse.redirect(new URL("/resume/", request.url), 308);
  }
  if (pathname === "/invite") {
    return NextResponse.redirect(new URL("/invite/", request.url), 308);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/beads", "/id-photo", "/resume", "/invite"],
};
