import { NextRequest, NextResponse } from "next/server";
import { verifyEmail } from "@/lib/verification";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    const result = await verifyEmail(email.trim());
    return NextResponse.json(result);
  } catch (error) {
    console.error("Test verification failed:", error);
    return NextResponse.json(
      { error: "Verification failed" },
      { status: 500 }
    );
  }
}
