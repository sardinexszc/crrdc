import { NextRequest, NextResponse } from "next/server";
import { provisionPendingUser } from "@/utils/auth/provision-user";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    await provisionPendingUser({
      userId: String(body?.userId || ""),
      email: String(body?.email || ""),
      fullName: String(body?.fullName || ""),
      clsuEmail: body?.clsuEmail ? String(body.clsuEmail) : null,
      division: body?.division ? String(body.division) : null,
      employeeType: body?.employeeType ? String(body.employeeType) : null,
    });

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Provisioning failed." },
      { status: 400 }
    );
  }
}
