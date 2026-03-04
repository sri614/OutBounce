import { NextRequest, NextResponse } from "next/server";
import {
  exchangeCodeForTokens,
  getAccountInfo,
  createCustomProperties,
} from "@/lib/hubspot/client";
import { prisma } from "@/lib/db";

/**
 * GET /api/auth/hubspot/callback
 * Handles the OAuth callback from HubSpot
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(
      new URL("/?error=no_code", request.url)
    );
  }

  try {
    // Exchange code for tokens
    const tokens = await exchangeCodeForTokens(code);

    // Get account info
    const accountInfo = await getAccountInfo(tokens.access_token);

    // Upsert user in database
    const user = await prisma.user.upsert({
      where: { hubspotPortalId: accountInfo.portalId.toString() },
      update: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        hubspotDomain: accountInfo.hub_domain,
      },
      create: {
        hubspotPortalId: accountInfo.portalId.toString(),
        hubspotDomain: accountInfo.hub_domain,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
      },
    });

    // Create custom properties in HubSpot (idempotent)
    await createCustomProperties(tokens.access_token).catch(console.error);

    // Set session cookie
    const sessionData = Buffer.from(
      JSON.stringify({ userId: user.id, portalId: user.hubspotPortalId })
    ).toString("base64");

    const response = NextResponse.redirect(
      new URL("/dashboard", request.url)
    );

    response.cookies.set("outbounce_session", sessionData, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("HubSpot OAuth error:", error);
    return NextResponse.redirect(
      new URL("/?error=auth_failed", request.url)
    );
  }
}
