import { NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";
import { isClsuEmail } from "@/utils/auth/email-domain";

export const runtime = "nodejs";

export async function POST() {
  const SUPER_ADMIN_EMAIL = "crrdc@clsu.edu.ph";
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok || !guard.user) {
    return guard.response;
  }

  try {
    const { data: actorProfile } = await supabaseAdmin
      .from("users")
      .select("role")
      .eq("id", guard.user.id)
      .maybeSingle();

    if (!isSuperUser(guard.user.email, actorProfile?.role)) {
      return NextResponse.json({ ok: false, error: "Only the super admin can run pending normalization." }, { status: 403 });
    }

    const { data: legacyUsers, error: fetchError } = await supabaseAdmin
      .from("users")
      .select("id, email")
      .eq("role", "user");

    if (fetchError) {
      throw fetchError;
    }

    const rows = (legacyUsers || []).filter((row) => {
      const email = String(row.email || "").trim().toLowerCase();
      return Boolean(email) && isClsuEmail(email) && email !== SUPER_ADMIN_EMAIL;
    });
    if (rows.length === 0) {
      return NextResponse.json({
        ok: true,
        normalizedCount: 0,
        normalizedEmails: [],
      });
    }

    const ids = rows.map((row) => row.id);
    const normalizedEmails = rows.map((row) => row.email);

    const { error: normalizeError } = await supabaseAdmin
      .from("users")
      .update({
        role: "pending",
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .in("id", ids)
      .eq("role", "user");

    if (normalizeError) {
      throw normalizeError;
    }

    return NextResponse.json({
      ok: true,
      normalizedCount: ids.length,
      normalizedEmails,
    });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Failed to normalize legacy users." },
      { status: 500 }
    );
  }
}
