import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isClsuEmail, normalizeEmail } from "@/utils/auth/email-domain";
import { isSuperUser } from "@/utils/auth/rbac";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

function resolveCanonicalAppUrl(request: NextRequest) {
  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredAppUrl && /^https?:\/\//.test(configuredAppUrl)) {
    return configuredAppUrl.replace(/\/$/, "");
  }

  // In Vercel previews, this ensures auth links still return to the production domain.
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (productionHost) {
    return `https://${productionHost.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  }

  return request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  try {
    // Verify super-admin access
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: () => {},
        },
      }
    );

    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser?.email) {
      return NextResponse.json(
        { error: "Not authenticated." },
        { status: 401 }
      );
    }

    // Check if user is super-admin
    const { data: userData, error: userLookupError } = await supabase
      .from("users")
      .select("role")
      .eq("id", authUser.id)
      .maybeSingle();

    if (userLookupError || !userData) {
      return NextResponse.json(
        { error: "Unable to verify admin status." },
        { status: 403 }
      );
    }

    if (!isSuperUser(authUser.email, userData.role)) {
      return NextResponse.json(
        { error: "Only super-admin can invite employees." },
        { status: 403 }
      );
    }

    const { email, fullName, division, employeeType } = await request.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { error: "Email is required." },
        { status: 400 }
      );
    }

    const normalizedEmail = normalizeEmail(email);

    // Validate CLSU email
    if (!isClsuEmail(normalizedEmail)) {
      return NextResponse.json(
        { error: "Only @clsu.edu.ph email addresses are allowed." },
        { status: 400 }
      );
    }

    // Check if user already exists in auth
    const { data: authUsers, error: authListError } = await supabaseAdmin.auth.admin.listUsers();

    if (authListError) {
      console.error("Auth user list error:", authListError);
      return NextResponse.json(
        { error: "Unable to verify email." },
        { status: 500 }
      );
    }

    const existingAuthUser = authUsers?.users.find(
      (u) => normalizeEmail(u.email || "") === normalizedEmail
    );

    let userId = existingAuthUser?.id;

    // If user doesn't exist in auth, create them
    if (!existingAuthUser) {
      const { data: newAuthUser, error: createAuthError } = await supabaseAdmin.auth.admin.createUser({
        email: normalizedEmail,
        password: Math.random().toString(36).slice(-12),
        email_confirm: false,
      });

      if (createAuthError) {
        console.error("Auth creation error:", createAuthError);
        return NextResponse.json(
          { error: "Unable to register email address." },
          { status: 500 }
        );
      }

      userId = newAuthUser?.user?.id;
    }

    if (!userId) {
      return NextResponse.json(
        { error: "Unable to create user." },
        { status: 500 }
      );
    }

    // Upsert user with pending role and invitation status
    const { error: upsertError } = await supabaseAdmin
      .from("users")
      .upsert(
        {
          id: userId,
          email: normalizedEmail,
          full_name: fullName || normalizedEmail.split("@")[0],
          role: "pending",
          is_active: false,
          invitation_status: "pending_invite",
          invitation_sent_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (upsertError) {
      console.error("User upsert error:", upsertError);
      return NextResponse.json(
        { error: "Unable to provision user." },
        { status: 500 }
      );
    }

    // Send magic link via Supabase
    const appUrl = resolveCanonicalAppUrl(request);

    const { error: magicLinkError } = await supabaseAdmin.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        emailRedirectTo: `${appUrl}/auth/finish?next=/dashboard`,
      },
    });

    if (magicLinkError) {
      console.error("Magic link error:", magicLinkError);
      // Update invitation status to failed
      await supabaseAdmin
        .from("users")
        .update({ invitation_status: "invite_failed" })
        .eq("id", userId);

      return NextResponse.json(
        { error: "Unable to send invitation email. Please try again later." },
        { status: 500 }
      );
    }

    // Update invitation status to sent
    await supabaseAdmin
      .from("users")
      .update({
        invitation_status: "invite_sent",
        last_invitation_sent_at: new Date().toISOString(),
      })
      .eq("id", userId);

    // Log the invitation action
    await supabaseAdmin
      .from("activity_logs")
      .insert({
        user_id: authUser.id,
        action: "invited_employee",
        table_name: "users",
        record_id: userId,
        details: {
          invitedEmail: normalizedEmail,
          division: division || null,
          employeeType: employeeType || null,
          sentVia: "magic_link",
        },
        ip_address: request.headers.get("x-forwarded-for") || "unknown",
      });

    return NextResponse.json({
      ok: true,
      message: `Invitation sent to ${normalizedEmail}`,
      userId,
    });
  } catch (error: any) {
    console.error("Invite employee error:", error);
    return NextResponse.json(
      { error: error?.message || "An error occurred while sending the invitation." },
      { status: 500 }
    );
  }
}
