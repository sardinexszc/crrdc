import { NextResponse } from "next/server";
import { getDriveOwnerEmail, readDriveToken } from "@/utils/google/drive";

export const runtime = "nodejs";

export async function GET() {
  const ownerEmail = getDriveOwnerEmail();
  try {
    const token = await readDriveToken();
    return NextResponse.json({
      ok: true,
      connected: true,
      email: token.email,
      ownerEmail,
    });
  } catch (error: any) {
    return NextResponse.json({
      ok: true,
      connected: false,
      ownerEmail,
      error: error?.message || "Google Drive not connected.",
    });
  }
}
