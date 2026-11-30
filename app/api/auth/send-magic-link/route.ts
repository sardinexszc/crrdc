import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isClsuEmail, normalizeEmail } from "@/utils/auth/email-domain";
import { isMagicLinkAuthEnabled } from "@/utils/auth/provider-flags";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { clientIp, hitRateLimit } from "@/utils/auth/rate-limit";

// Same response whether or not the email is on the whitelist, so the endpoint
// cannot be used to discover which addresses belong to staff.
const SENT = () => NextResponse.json({ ok: true });
const TOO_MANY = () =>
  NextResponse.json({ ok: false, error: "Too many requests. Please wait a few minutes before trying again." }, { status: 429 });
const FAILED = () =>
  NextResponse.json({ ok: false, error: "Failed to send sign-in link. Please try again." }, { status: 500 });

export async function POST(request: NextRequest) {
  if (!isMagicLinkAuthEnabled()) {
    return NextResponse.json(
      { ok: false, error: "Magic link sign-in is currently disabled." },
      { status: 503 }
    );
  }

  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error("Magic link: SUPABASE_SERVICE_ROLE_KEY is not set");
      return FAILED();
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

    // At most 3 links per email and 10 per IP address every 15 minutes.
    const { limited } = await hitRateLimit([
      { bucket: `magic-link:email:${email}`, limit: 3, windowSeconds: 15 * 60 },
      { bucket: `magic-link:ip:${clientIp(request.headers)}`, limit: 10, windowSeconds: 15 * 60 },
    ]);
    if (limited) {
      return TOO_MANY();
    }

    const { data: whitelistEntry, error: whitelistError } = await supabaseAdmin
      .from("email_whitelist")
      .select("email")
      .eq("email", email)
      .eq("is_active", true)
      .maybeSingle();

    if (whitelistError) {
      console.error("Magic link: whitelist lookup failed", whitelistError);
      return FAILED();
    }

    if (!whitelistEntry) {
      return SENT();
    }

    const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    const appUrl =
      configuredAppUrl && /^https?:\/\//.test(configuredAppUrl)
        ? configuredAppUrl.replace(/\/$/, "")
        : request.nextUrl.origin;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Magic link: Supabase URL or anon key is not set");
      return FAILED();
    }

    // Whitelisted staff get their login account created here, so Supabase's
    // public sign-ups can stay turned off. An "already registered" error just
    // means the account exists.
    const { error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      email_confirm: true,
    });
    if (createError && !/already|registered|exists/i.test(createError.message || "")) {
      console.error("Magic link: could not create auth user", createError.message);
      return FAILED();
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
        shouldCreateUser: false,
        // Magic links may return tokens in URL fragments, which only client pages can read.
        emailRedirectTo: `${appUrl}/auth/finish?next=/dashboard`,
      },
    });

    if (otpError) {
      const message = String(otpError.message || "");
      const normalized = message.toLowerCase();

      console.error("Magic link send failed", {
        message,
        status: (otpError as { status?: number })?.status,
        code: (otpError as { code?: string })?.code,
      });

      if (normalized.includes("rate") || normalized.includes("too many")) {
        return TOO_MANY();
      }

      return FAILED();
    }

    return SENT();
  } catch (error) {
    console.error("Magic link route error", error);
    return FAILED();
  }
}
