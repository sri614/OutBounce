import { NextResponse } from "next/server";
import { getAuthUrl } from "@/lib/hubspot/client";

/**
 * GET /api/auth/hubspot
 * Redirects user to HubSpot OAuth authorization page
 */
export async function GET() {
  const authUrl = getAuthUrl();
  return NextResponse.redirect(authUrl);
}
