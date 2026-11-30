import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { requireSuperAdmin } from "@/utils/auth/api-guard";

// The whitelist decides who may log in, so only the super admin can change it.
const WHITELIST_ROUTE = "/user-approvals";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_ROLES = new Set(["administrative", "information_communication"]);
const ALLOWED_EMPLOYEE_TYPES = new Set(["academic", "non_academic"]);

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireSuperAdmin(WHITELIST_ROUTE);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ ok: false, error: "Invalid id." }, { status: 400 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.is_active === "boolean") updates.is_active = body.is_active;
  if (typeof body.full_name === "string") updates.full_name = body.full_name.trim().slice(0, 200);
  if (typeof body.role === "string") {
    if (!ALLOWED_ROLES.has(body.role)) {
      return NextResponse.json({ ok: false, error: "Invalid role." }, { status: 400 });
    }
    updates.role = body.role;
  }
  if (typeof body.employee_type === "string") {
    if (!ALLOWED_EMPLOYEE_TYPES.has(body.employee_type)) {
      return NextResponse.json({ ok: false, error: "Invalid employee type." }, { status: 400 });
    }
    updates.employee_type = body.employee_type;
  }
  if (typeof body.division === "string") updates.division = body.division.trim().slice(0, 200);
  if (typeof body.phone === "string") updates.phone = body.phone.trim().slice(0, 50);

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ ok: false, error: "Nothing to update." }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from("email_whitelist")
    .update(updates)
    .eq("id", id);

  if (error) {
    console.error("whitelist change failed", error);
    return NextResponse.json({ ok: false, error: "Unable to update the whitelist." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireSuperAdmin(WHITELIST_ROUTE);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ ok: false, error: "Invalid id." }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from("email_whitelist")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("whitelist change failed", error);
    return NextResponse.json({ ok: false, error: "Unable to update the whitelist." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
