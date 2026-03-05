import { NextResponse } from "next/server";
import { getDriveOwnerEmail, readDriveToken } from "@/utils/google/drive";
import { requireModuleAccess } from "@/utils/auth/api-guard";

export const runtime = "nodejs";

export async function GET() {
  const guard = await requireModuleAccess("/document-management");
  if (!guard.ok) {
    return guard.response;
  }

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
