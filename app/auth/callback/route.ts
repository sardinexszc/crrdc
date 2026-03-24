import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { normalizeEmail } from "@/utils/auth/email-domain";
import { isSuperUser } from "@/utils/auth/rbac";
import { supabaseAdmin } from "@/utils/supabase/admin";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=oauth", request.url));
  }

  let response = NextResponse.redirect(new URL("/dashboard", request.url));

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
          response = NextResponse.redirect(new URL("/dashboard", request.url));
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const signOutAndRedirect = async (path: string) => {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL(path, request.url));
  };

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) {
    return NextResponse.redirect(new URL("/login?error=oauth", request.url));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return NextResponse.redirect(new URL("/login?error=oauth", request.url));
  }

  const normalizedEmail = normalizeEmail(user.email);
  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    normalizedEmail.split("@")[0];

  // Super admin always has access — ensure record exists and redirect to dashboard
  if (isSuperUser(normalizedEmail, null)) {
    await supabaseAdmin
      .from("users")
      .upsert(
        {
          id: user.id,
          email: normalizedEmail,
          full_name: displayName,
          role: "super_admin",
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "email" }
      );
    return response;
  }

  // Check email whitelist
  const { data: whitelistEntry, error: whitelistError } = await supabaseAdmin
    .from("email_whitelist")
    .select("email, full_name, role, employee_type, division, phone")
    .eq("email", normalizedEmail)
    .eq("is_active", true)
    .maybeSingle();

  if (whitelistError || !whitelistEntry) {
    return signOutAndRedirect("/login?error=not_authorized");
  }

  // Provision or update user from whitelist data
  const { error: userUpsertError } = await supabaseAdmin
    .from("users")
    .upsert(
      {
        id: user.id,
        email: normalizedEmail,
        full_name: whitelistEntry.full_name || displayName,
        role: whitelistEntry.role || "information_communication",
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "email" }
    );

  if (userUpsertError) {
    return signOutAndRedirect("/login?error=provisioning");
  }

  // Provision or update user profile
  await supabaseAdmin
    .from("user_profiles")
    .upsert(
      {
        user_id: user.id,
        clsu_email: normalizedEmail,
        employee_type: whitelistEntry.employee_type || "non_academic",
        division: whitelistEntry.division || null,
        phone: whitelistEntry.phone || null,
      },
      { onConflict: "user_id" }
    );

  return response;
}
