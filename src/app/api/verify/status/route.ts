import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { decodeSession } from "@/lib/utils";

async function getUserId(request: NextRequest): Promise<string | null> {
  const session = request.cookies.get("outbounce_session")?.value;
  if (!session) return null;

  const data = decodeSession(session);
  return (data?.userId as string) || null;
}

/**
 * GET /api/verify/status?jobId=xxx
 * Returns the status of a verification job
 */
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const jobId = request.nextUrl.searchParams.get("jobId");

  if (jobId) {
    // Get specific job
    const job = await prisma.verificationJob.findFirst({
      where: { id: jobId, userId },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    return NextResponse.json({ job });
  }

  // Get all jobs for user (most recent first)
  const jobs = await prisma.verificationJob.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return NextResponse.json({ jobs });
}
