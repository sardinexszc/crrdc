import { NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isClsuEmail } from "@/utils/auth/email-domain";
import { provisionPendingUser } from "@/utils/auth/provision-user";
import { isSuperUser } from "@/utils/auth/rbac";

export const runtime = "nodejs";

export async function POST() {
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
      return NextResponse.json({ ok: false, error: "Only the super admin can repair pending users." }, { status: 403 });
    }

    const existingUsersResult = await supabaseAdmin
      .from("users")
      .select("id,email");

    if (existingUsersResult.error) {
      throw existingUsersResult.error;
    }

    const existingIds = new Set((existingUsersResult.data || []).map((row) => row.id));

    const repaired: string[] = [];
    const skipped: string[] = [];
    const failures: Array<{ email: string; reason: string }> = [];

    const perPage = 200;
    let page = 1;

    while (true) {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
      if (error) {
        throw error;
      }

      const authUsers = data.users || [];
      for (const authUser of authUsers) {
        const email = authUser.email || "";
        if (!authUser.id || !email) {
          skipped.push(authUser.id || "unknown");
          continue;
        }

        if (!isClsuEmail(email)) {
          skipped.push(email);
          continue;
        }

        if (existingIds.has(authUser.id)) {
          skipped.push(email);
          continue;
        }

        try {
          await provisionPendingUser({
            userId: authUser.id,
            email,
            fullName:
              authUser.user_metadata?.full_name ||
              authUser.user_metadata?.name ||
              email.split("@")[0],
            clsuEmail: email,
          });
          existingIds.add(authUser.id);
          repaired.push(email);
        } catch (provisionError: any) {
          failures.push({
            email,
            reason: provisionError?.message || "Provisioning failed.",
          });
        }
      }

      if (authUsers.length < perPage) {
        break;
      }

      page += 1;
    }

    return NextResponse.json({
      ok: true,
      repairedCount: repaired.length,
      repaired,
      skippedCount: skipped.length,
      failureCount: failures.length,
      failures,
    });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Failed to repair pending users." },
      { status: 500 }
    );
  }
}
