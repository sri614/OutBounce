import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  fetchAllContacts,
  fetchListContacts,
  refreshAccessToken,
  batchUpdateContacts,
} from "@/lib/hubspot/client";
import { verifyEmail } from "@/lib/verification";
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
 * POST /api/verify/start
 * Starts a verification job for HubSpot contacts (optionally from a specific list)
 */
export async function POST(request: NextRequest) {
  const user = await getUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Parse optional listId/listName from body
    let listId: string | undefined;
    let listName: string | undefined;
    try {
      const body = await request.json();
      listId = body.listId;
      listName = body.listName;
    } catch {
      // No body or invalid JSON — that's fine, use all contacts
    }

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

    // Fetch contacts — from list or all
    const contacts = listId
      ? await fetchListContacts(accessToken, listId)
      : await fetchAllContacts(accessToken);

    const emailContacts = contacts.filter((c) => c.properties.email);

    if (emailContacts.length === 0) {
      return NextResponse.json(
        { error: "No contacts with email addresses found" },
        { status: 400 }
      );
    }

    // Skip contacts verified within the last 90 days
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    const contactsToVerify = emailContacts.filter((c) => {
      const verifiedAt = c.properties.outbounce_verified_at;
      if (!verifiedAt) return true;
      const verifiedDate = new Date(verifiedAt);
      return verifiedDate < ninetyDaysAgo;
    });

    const skippedCount = emailContacts.length - contactsToVerify.length;

    if (contactsToVerify.length === 0) {
      return NextResponse.json(
        { error: "All contacts were verified within the last 90 days" },
        { status: 400 }
      );
    }

    // Create verification job
    const job = await prisma.verificationJob.create({
      data: {
        userId: user.id,
        totalContacts: contactsToVerify.length,
        skippedCount,
        hubspotListId: listId || null,
        hubspotListName: listName || null,
        status: "processing",
        startedAt: new Date(),
      },
    });

    // Process in background (non-blocking)
    processVerificationJob(job.id, contactsToVerify, accessToken).catch(
      console.error
    );

    return NextResponse.json({
      jobId: job.id,
      totalContacts: contactsToVerify.length,
      skipped: skippedCount,
      listId: listId || null,
      listName: listName || null,
      status: "processing",
    });
  } catch (error) {
    console.error("Failed to start verification:", error);
    return NextResponse.json(
      { error: "Failed to start verification" },
      { status: 500 }
    );
  }
}

/**
 * Background verification processing
 */
async function processVerificationJob(
  jobId: string,
  contacts: Array<{ id: string; properties: { email?: string } }>,
  accessToken: string
) {
  const batchSize = 5; // Lower batch for SMTP verification
  let processed = 0;
  const counts = {
    valid: 0,
    invalid: 0,
    disposable: 0,
    catch_all: 0,
    unknown: 0,
    risky: 0,
  };

  const hubspotUpdates: Array<{
    id: string;
    result: string;
    confidence: number;
    subStatus: string | null;
    isCatchAll: boolean;
    isFreeProvider: boolean;
  }> = [];

  try {
    for (let i = 0; i < contacts.length; i += batchSize) {
      const batch = contacts.slice(i, i + batchSize);

      const results = await Promise.all(
        batch.map(async (contact) => {
          const email = contact.properties.email!;
          const verification = await verifyEmail(email, {
            enableSmtp: true, // SMTP verification enabled
          });

          return {
            contactId: contact.id,
            ...verification,
          };
        })
      );

      // Save results to database
      await prisma.verificationResult.createMany({
        data: results.map((r) => ({
          jobId,
          contactId: r.contactId,
          email: r.email,
          result: r.result,
          confidence: r.confidence,
          subStatus: r.subStatus,
          isFreeProvider: r.isFreeProvider,
          isRoleBased: r.isRoleBased,
          isCatchAll: r.isCatchAll,
          isDisposable: r.isDisposable,
          mxFound: r.mxFound,
          mxRecord: r.mxRecord,
          smtpProvider: r.smtpProvider,
          suggestion: r.suggestion,
        })),
      });

      // Accumulate HubSpot updates
      for (const r of results) {
        hubspotUpdates.push({
          id: r.contactId,
          result: r.result,
          confidence: r.confidence,
          subStatus: r.subStatus,
          isCatchAll: r.isCatchAll,
          isFreeProvider: r.isFreeProvider,
        });

        const key = r.result as keyof typeof counts;
        if (key in counts) counts[key]++;
      }

      processed += batch.length;

      // Delay between batches to avoid SMTP rate limiting
      if (i + batchSize < contacts.length) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }

      // Update job progress
      await prisma.verificationJob.update({
        where: { id: jobId },
        data: {
          processed,
          validCount: counts.valid,
          invalidCount: counts.invalid,
          disposableCount: counts.disposable,
          catchAllCount: counts.catch_all,
          unknownCount: counts.unknown,
          riskyCount: counts.risky,
        },
      });
    }

    // Sync results back to HubSpot in batches
    await batchUpdateContacts(accessToken, hubspotUpdates);

    // Mark all results as synced
    await prisma.verificationResult.updateMany({
      where: { jobId },
      data: { syncedToHubspot: true },
    });

    // Mark job as completed
    await prisma.verificationJob.update({
      where: { id: jobId },
      data: {
        status: "completed",
        completedAt: new Date(),
      },
    });
  } catch (error) {
    console.error(`Job ${jobId} failed:`, error);
    await prisma.verificationJob.update({
      where: { id: jobId },
      data: {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
      },
    });
  }
}
