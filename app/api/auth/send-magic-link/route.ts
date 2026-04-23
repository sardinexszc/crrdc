import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isClsuEmail, normalizeEmail } from "@/utils/auth/email-domain";
import { isMagicLinkAuthEnabled } from "@/utils/auth/provider-flags";
import { supabaseAdmin } from "@/utils/supabase/admin";

export async function POST(request: NextRequest) {
  if (!isMagicLinkAuthEnabled()) {
    return NextResponse.json(
      { ok: false, error: "Magic link sign-in is currently disabled." },
      { status: 503 }
    );
  }

  try {
    const hasServiceRoleKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
    if (!hasServiceRoleKey) {
      return NextResponse.json(
        {
          ok: false,
          error: "Server auth configuration is incomplete: SUPABASE_SERVICE_ROLE_KEY is missing.",
        },
        { status: 500 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const email = normalizeEmail(String(body?.email || ""));

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!isClsuEmail(email)) {
      return NextResponse.json(
        { ok: false, error: "Only @clsu.edu.ph email accounts are accepted." },
        { status: 400 }
      );
    }

    const { data: whitelistEntry, error: whitelistError } = await supabaseAdmin
      .from("email_whitelist")
      .select("email")
      .eq("email", email)
      .eq("is_active", true)
      .maybeSingle();

    if (whitelistError) {
      return NextResponse.json(
        { ok: false, error: "Unable to validate account authorization." },
        { status: 500 }
      );
    }

    if (!whitelistEntry) {
      return NextResponse.json(
        { ok: false, error: "Your email is not authorized for this portal. Contact the administrator." },
        { status: 403 }
      );
    }

    const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    const appUrl =
      configuredAppUrl && /^https?:\/\//.test(configuredAppUrl)
        ? configuredAppUrl.replace(/\/$/, "")
        : request.nextUrl.origin;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { ok: false, error: "Auth configuration is incomplete. Please contact the administrator." },
        { status: 500 }
      );
    }

    // Use anon auth client for OTP operations; service role is for privileged DB reads/writes.
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { error: otpError } = await supabaseAuth.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        // Magic links may return tokens in URL fragments, which only client pages can read.
        emailRedirectTo: `${appUrl}/auth/finish?next=/dashboard`,
      },
    });

    if (otpError) {
      const message = String(otpError.message || "");
      const normalized = message.toLowerCase();

      console.error("Magic link send failed", {
        message,
        status: (otpError as any)?.status,
        code: (otpError as any)?.code,
        email,
      });

      if (message.toLowerCase().includes("rate") || message.toLowerCase().includes("too many")) {
        return NextResponse.json(
          { ok: false, error: "Too many requests. Please wait a moment before trying again." },
          { status: 429 }
        );
      }

      if (normalized.includes("email logins are disabled")) {
        return NextResponse.json(
          { ok: false, error: "Email sign-in is disabled in Supabase Auth settings." },
          { status: 503 }
        );
      }

      return NextResponse.json(
        {
          ok: false,
          error: "Failed to send sign-in link. Please try again.",
          ...(process.env.NODE_ENV !== "production" ? { details: message } : {}),
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    const message = String(error?.message || "");
    if (message) {
      console.error("Magic link route error", message);
    }

    return NextResponse.json(
      {
        ok: false,
        error: "Failed to send sign-in link. Please try again.",
        ...(process.env.NODE_ENV !== "production" ? { details: message || "Unknown server error." } : {}),
      },
      { status: 500 }
    );
  }
}
