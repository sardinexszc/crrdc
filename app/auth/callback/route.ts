import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { isClsuEmail, normalizeEmail } from "@/utils/auth/email-domain";
import { isSuperUser, normalizeUserRole } from "@/utils/auth/rbac";
import { provisionPendingUser } from "@/utils/auth/provision-user";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const nextPath = requestUrl.searchParams.get("next") || "/dashboard";
  const safeNextPath = nextPath.startsWith("/") ? nextPath : "/dashboard";

  console.log("[callback] params:", { code: !!code, tokenHash: !!tokenHash, type, url: request.url });

  let response = NextResponse.redirect(new URL(safeNextPath, request.url));

  const redirectWithSignOut = async (path: string) => {
    // IMPORTANT: Do NOT reuse 'response' here. supabase.auth.signOut() triggers
    // setAll() which overwrites the outer 'response' variable. We await signOut
    // to clear the session, then create a fresh redirect to the target path.
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL(path, request.url));
  };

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

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" });
    if (error) {
      console.error("[callback] verifyOtp error:", error.message);
      return NextResponse.redirect(new URL(`/login?error=oauth&msg=${encodeURIComponent(error.message)}`, request.url));
    }
    console.log("[callback] verifyOtp success");
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("[callback] exchangeCode error:", error.message);
      return NextResponse.redirect(new URL(`/login?error=oauth&msg=${encodeURIComponent(error.message)}`, request.url));
    }
    console.log("[callback] exchangeCode success");
  } else {
    console.error("[callback] no token_hash or code in URL");
    return NextResponse.redirect(new URL("/login?error=oauth&msg=no_token", request.url));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    console.error("[callback] no user after verify");
    return NextResponse.redirect(new URL("/login?error=oauth&msg=no_user", request.url));
  }

  const normalizedEmail = normalizeEmail(user.email);
  if (!isClsuEmail(normalizedEmail)) {
    return redirectWithSignOut("/login?error=domain");
  }

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    normalizedEmail.split("@")[0];

  const { data: existingUser, error: existingUserError } = await supabase
    .from("users")
    .select("id, role, is_active, full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (existingUserError) {
    console.error("[callback] existingUser query error:", existingUserError.message);
    return redirectWithSignOut(`/login?error=provisioning&msg=${encodeURIComponent(existingUserError.message)}`);
  }

  if (!existingUser) {
    try {
      await provisionPendingUser({
        userId: user.id,
        email: normalizedEmail,
        fullName: displayName,
        clsuEmail: normalizedEmail,
      });
    } catch (e: any) {
      console.error("[callback] provisionPendingUser threw:", e?.message);
      return redirectWithSignOut(`/login?error=provisioning&msg=${encodeURIComponent(e?.message || "provision_failed")}`);
    }
  } else {
    const nextFullName = existingUser.full_name || displayName;
    const shouldNormalizeLegacyUserRole =
      !isSuperUser(normalizedEmail, existingUser.role) && normalizeUserRole(existingUser.role) === "pending";

    const { error: syncUserError } = await supabase
      .from("users")
      .update({
        email: normalizedEmail,
        full_name: nextFullName,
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
      console.error("[callback] syncUser error:", syncUserError.message);
      return redirectWithSignOut(`/login?error=provisioning&msg=${encodeURIComponent(syncUserError.message)}`);
    }
  }

  const effectiveRole = normalizeUserRole(existingUser?.role);
  const isApproved = effectiveRole !== "pending" && existingUser?.is_active !== false;

  if (!isApproved && !isSuperUser(normalizedEmail, existingUser?.role)) {
    return redirectWithSignOut("/login?pending=1");
  }

  return response;
}
