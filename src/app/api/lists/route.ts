import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { fetchLists, refreshAccessToken } from "@/lib/hubspot/client";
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
 * GET /api/lists
 * Fetches contact lists from HubSpot
 */
export async function GET(request: NextRequest) {
  const user = await getUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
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

    const data = await fetchLists(accessToken);

    return NextResponse.json({
      lists: data.lists.map((l) => ({
        id: l.listId,
        name: l.name,
        type: l.processingType,
        size: l.size,
        updatedAt: l.updatedAt,
      })),
      total: data.total,
    });
  } catch (error) {
    console.error("Failed to fetch lists:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to fetch lists: ${message}` },
      { status: 500 }
    );
  }
}
