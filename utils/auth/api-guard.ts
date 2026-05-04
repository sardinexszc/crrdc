import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { canAccessRoute, getEffectiveRoleForAccess, normalizeUserRole } from "@/utils/auth/rbac";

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

  const role = getEffectiveRoleForAccess(profile?.role);

  // Only block a user when we KNOW they are pending (profile exists, is_active is
  // explicitly false, and they have no recognised role).  When the profile is null
  // (e.g. a Supabase Auth user whose public.users row hasn't been created yet) we
  // fall through and allow access so that legitimate employees are not locked out.
  if (profile !== null && profile !== undefined) {
    const normalizedRole = normalizeUserRole(profile.role);
    const isActive = Boolean(profile.is_active);
    if (!isActive && normalizedRole === "pending") {
      return {
        ok: false,
        response: NextResponse.json({ ok: false, error: "Account pending approval" }, { status: 403 }),
      };
    }
  }

  const canAccess = canAccessRoute(role, moduleRoute, user.email, profile?.role);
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
  };
}
