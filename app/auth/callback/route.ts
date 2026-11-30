import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { isClsuEmail, normalizeEmail } from "@/utils/auth/email-domain";
import { isSuperUser, normalizeUserRole } from "@/utils/auth/rbac";
import { provisionPendingUser } from "@/utils/auth/provision-user";
import { supabaseAdmin } from "@/utils/supabase/admin";

// Only allow same-origin relative paths. Rejects "//host", "/\\host", control
// characters and anything that resolves to another origin.
const sanitizeNextPath = (input: string | null) => {
  const fallback = "/dashboard";
  const value = String(input || "").trim();
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (/[\\\u0000-\u001f]/.test(value)) return fallback;

  const base = "http://localhost";
  try {
    const resolved = new URL(value, base);
    if (resolved.origin !== base) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
};

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const otpType = requestUrl.searchParams.get("type") as EmailOtpType | null;
  const mode = requestUrl.searchParams.get("mode");
  const safeNextPath = sanitizeNextPath(requestUrl.searchParams.get("next"));

  const authError = requestUrl.searchParams.get("error");
  const authErrorDescription = requestUrl.searchParams.get("error_description");
  if (authError || authErrorDescription) {
    const message = encodeURIComponent(authErrorDescription || authError || "Authentication failed.");
    return NextResponse.redirect(new URL(`/loginaccesscrrdc2026?error=oauth&message=${message}`, request.url));
  }

  const allowExistingSession = mode === "session";

  if (!code && !(tokenHash && otpType) && !allowExistingSession) {
    return NextResponse.redirect(new URL("/loginaccesscrrdc2026?error=oauth", request.url));
  }

  let response = NextResponse.redirect(new URL(safeNextPath, request.url));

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
          response = NextResponse.redirect(new URL(safeNextPath, request.url));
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

  if (code) {
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) {
      return NextResponse.redirect(new URL("/loginaccesscrrdc2026?error=oauth", request.url));
    }
  } else if (tokenHash && otpType) {
    const { error: verifyError } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    });

    if (verifyError) {
      return NextResponse.redirect(new URL("/loginaccesscrrdc2026?error=oauth", request.url));
    }
  } else if (!allowExistingSession) {
    return NextResponse.redirect(new URL("/loginaccesscrrdc2026?error=oauth", request.url));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return NextResponse.redirect(new URL("/loginaccesscrrdc2026?error=oauth", request.url));
  }

  const normalizedEmail = normalizeEmail(user.email);
  if (!isClsuEmail(normalizedEmail)) {
    return signOutAndRedirect("/loginaccesscrrdc2026?error=domain");
  }

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    normalizedEmail.split("@")[0];

  // Check email whitelist
  const { data: whitelistEntry, error: whitelistError } = await supabaseAdmin
    .from("email_whitelist")
    .select("email, full_name, role, employee_type, division, phone")
    .eq("email", normalizedEmail)
    .eq("is_active", true)
    .maybeSingle();

  if (whitelistError || !whitelistEntry) {
    return signOutAndRedirect("/loginaccesscrrdc2026?error=not_authorized");
  }

  const { data: existingUser, error: existingUserError } = await supabase
    .from("users")
    .select("id, role, is_active, full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (existingUserError) {
    return signOutAndRedirect("/loginaccesscrrdc2026?error=provisioning");
  }

  if (!existingUser) {
    try {
      await provisionPendingUser({
        userId: user.id,
        email: normalizedEmail,
        fullName: whitelistEntry.full_name || displayName,
        clsuEmail: normalizedEmail,
        division: whitelistEntry.division,
        employeeType: whitelistEntry.employee_type,
      });
    } catch {
      return signOutAndRedirect("/loginaccesscrrdc2026?error=provisioning");
    }

    return signOutAndRedirect("/loginaccesscrrdc2026?pending=1");
  }

  const shouldNormalizeLegacyUserRole =
    !isSuperUser(normalizedEmail, existingUser.role) && normalizeUserRole(existingUser.role) === "pending";

  const { error: syncUserError } = await supabase
    .from("users")
    .update({
      email: normalizedEmail,
      full_name: existingUser.full_name || whitelistEntry.full_name || displayName,
      ...(shouldNormalizeLegacyUserRole
        ? {
            role: "pending",
            is_active: false,
          }
        : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);

  if (syncUserError) {
    return signOutAndRedirect("/loginaccesscrrdc2026?error=provisioning");
  }

  const effectiveRole = normalizeUserRole(existingUser.role);
  const isApproved = effectiveRole !== "pending" && existingUser.is_active !== false;

  if (!isApproved && !isSuperUser(normalizedEmail, existingUser.role)) {
    return signOutAndRedirect("/loginaccesscrrdc2026?pending=1");
  }

  return response;
}
