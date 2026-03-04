import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchAllContacts, fetchListContacts, refreshAccessToken } from "@/lib/hubspot/client";
import { decodeSession } from "@/lib/utils";

async function getUser(request: NextRequest) {
  const session = request.cookies.get("outbounce_session")?.value;
  if (!session) return null;

  const data = decodeSession(session);
  if (!data?.userId) return null;

  return prisma.user.findUnique({
    where: { id: data.userId as string },
  });
}

/**
 * GET /api/contacts
 * Fetches contacts from HubSpot (optionally filtered by list)
 */
export async function GET(request: NextRequest) {
  const user = await getUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Check if token needs refresh
    let accessToken = user.accessToken;
    if (new Date() >= user.tokenExpiresAt) {
      const tokens = await refreshAccessToken(user.refreshToken);
      accessToken = tokens.access_token;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
        },
      });
    }

    const listId = request.nextUrl.searchParams.get("listId");

    const contacts = listId
      ? await fetchListContacts(accessToken, listId)
      : await fetchAllContacts(accessToken);

    // Filter to contacts with email addresses
    const emailContacts = contacts
      .filter((c) => c.properties.email)
      .map((c) => ({
        id: c.id,
        email: c.properties.email!,
        firstName: c.properties.firstname || "",
        lastName: c.properties.lastname || "",
        company: c.properties.company || "",
        emailStatus: c.properties.outbounce_email_status || null,
        confidence: c.properties.outbounce_confidence
          ? parseInt(c.properties.outbounce_confidence)
          : null,
        verifiedAt: c.properties.outbounce_verified_at || null,
      }));

    return NextResponse.json({
      contacts: emailContacts,
      total: emailContacts.length,
    });
  } catch (error) {
    console.error("Failed to fetch contacts:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to fetch contacts: ${message}` },
      { status: 500 }
    );
  }
}
