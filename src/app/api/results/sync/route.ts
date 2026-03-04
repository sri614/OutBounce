import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  batchUpdateContacts,
  refreshAccessToken,
} from "@/lib/hubspot/client";
import { decodeSession } from "@/lib/utils";

/**
 * POST /api/results/sync
 * Syncs unsynced verification results back to HubSpot
 */
export async function POST(request: NextRequest) {
  const session = request.cookies.get("outbounce_session")?.value;
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = decodeSession(session);
  if (!data?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { jobId } = body;

  if (!jobId) {
    return NextResponse.json(
      { error: "jobId is required" },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: data.userId as string },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  try {
    // Refresh token if needed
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

    // Get unsynced results
    const unsyncedResults = await prisma.verificationResult.findMany({
      where: { jobId, syncedToHubspot: false },
    });

    if (unsyncedResults.length === 0) {
      return NextResponse.json({
        message: "All results already synced",
        synced: 0,
      });
    }

    // Sync to HubSpot
    await batchUpdateContacts(
      accessToken,
      unsyncedResults.map((r) => ({
        id: r.contactId,
        result: r.result,
        confidence: r.confidence,
        subStatus: r.subStatus,
        isCatchAll: r.isCatchAll,
        isFreeProvider: r.isFreeProvider,
      }))
    );

    // Mark as synced
    await prisma.verificationResult.updateMany({
      where: { jobId, syncedToHubspot: false },
      data: { syncedToHubspot: true },
    });

    return NextResponse.json({
      message: "Results synced to HubSpot",
      synced: unsyncedResults.length,
    });
  } catch (error) {
    console.error("Sync failed:", error);
    return NextResponse.json(
      { error: "Failed to sync results to HubSpot" },
      { status: 500 }
    );
  }
}
