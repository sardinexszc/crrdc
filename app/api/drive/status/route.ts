import { NextResponse } from "next/server";
import { checkDriveConnection, getDriveOwnerEmail } from "@/utils/google/drive";
import { requireModuleAccess } from "@/utils/auth/api-guard";

export const runtime = "nodejs";

export async function GET() {
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok) {
    return guard.response;
  }

  const ownerEmail = getDriveOwnerEmail();
  const result = await checkDriveConnection();
  if (result.connected) {
    return NextResponse.json({ ok: true, connected: true, email: result.email, ownerEmail });
  }
  return NextResponse.json({
    ok: true,
    connected: false,
    email: result.email,
    ownerEmail,
    error: result.reason,
  });
}
