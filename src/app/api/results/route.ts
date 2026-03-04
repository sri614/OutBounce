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
 * GET /api/results?jobId=xxx&page=1&limit=50&filter=valid
 * Returns verification results for a job
 */
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const jobId = searchParams.get("jobId");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);
  const filter = searchParams.get("filter");

  if (!jobId) {
    return NextResponse.json(
      { error: "jobId is required" },
      { status: 400 }
    );
  }

  // Verify the job belongs to this user
  const job = await prisma.verificationJob.findFirst({
    where: { id: jobId, userId },
  });

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const where: Record<string, unknown> = { jobId };
  if (filter && filter !== "all") {
    where.result = filter;
  }

  const [results, total] = await Promise.all([
    prisma.verificationResult.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { verifiedAt: "desc" },
    }),
    prisma.verificationResult.count({ where }),
  ]);

  return NextResponse.json({
    results,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    summary: {
      valid: job.validCount,
      invalid: job.invalidCount,
      disposable: job.disposableCount,
      catchAll: job.catchAllCount,
      unknown: job.unknownCount,
      risky: job.riskyCount,
    },
  });
}
