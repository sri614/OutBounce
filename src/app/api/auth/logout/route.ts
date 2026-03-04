import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/auth/logout
 * Clears the session cookie
 */
export async function POST(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.delete("outbounce_session");
  return response;
}
