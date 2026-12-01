import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Send signed-out visitors to /sign-in. This only checks that a session
 * cookie exists (fast, runs on every request); pages and actions verify the
 * session properly with requireWorkspace().
 */
const PUBLIC = [
  /^\/sign-(in|up)/,
  /^\/forgot-password/,
  /^\/reset-password/,
  /^\/api\/auth\//, // Better Auth (sign-in, Google callback, verify email)
  /^\/api\/webhooks\//, // Cal.com / Calendly
  /^\/api\/unsubscribe/, // links in emails
];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PUBLIC.some((re) => re.test(pathname)) || getSessionCookie(req)) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/sign-in";
  url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"] };
