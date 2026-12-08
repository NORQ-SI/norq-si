import { NextResponse, type NextRequest } from "next/server";

const PRIVATE = /^\/(admin|dashboard|workspace|submit-project|submission-confirmed|proposal|checkout|auth|dev|sign-in)(\/|$)/;

/**
 * Lightweight edge layer: private routes get noindex + no-store headers.
 * Authorization is NOT done here; it is enforced in the Data Access Layer.
 */
export function proxy(req: NextRequest) {
  const res = NextResponse.next();
  if (PRIVATE.test(req.nextUrl.pathname)) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    res.headers.set("Cache-Control", "private, no-store");
  }
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|robots.txt|sitemap.xml).*)"],
};
