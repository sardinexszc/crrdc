import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { canAccessRoute, getEffectiveRoleForAccess, isSuperUser, normalizeUserRole } from "@/utils/auth/rbac";

export async function requireModuleAccess(moduleRoute: string) {
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {
          return;
        },
      },
    }
  );

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 }),
    };
  }

  const { data: profile } = await supabase
    .from("users")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  // Deny by default: a session alone is not enough. The caller must have a
  // users row that is active and carries an approved role.
  if (!profile || !profile.is_active || normalizeUserRole(profile.role) === "pending") {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: "Account pending approval" }, { status: 403 }),
    };
  }

  const role = getEffectiveRoleForAccess(profile.role);

  const canAccess = canAccessRoute(role, moduleRoute, user.email, profile.role);
  if (!canAccess) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 }),
    };
  }

  return {
    ok: true,
    user,
    role,
    rawRole: profile.role as string | null,
  };
}

// Allows only an approved super admin (role-based, see isSuperUser).
export async function requireSuperAdmin(moduleRoute: string) {
  const guard = await requireModuleAccess(moduleRoute);
  if (!guard.ok) return guard;

  if (!isSuperUser(guard.user?.email, guard.rawRole)) {
    return {
      ok: false as const,
      response: NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 }),
    };
  }

  return guard;
}
