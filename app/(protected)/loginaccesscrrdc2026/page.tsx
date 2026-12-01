"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, Loader2, Mail, XCircle } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import { isGoogleAuthEnabled, isMagicLinkAuthEnabled } from "@/utils/auth/provider-flags";
import { getGoogleOAuthErrorMessage } from "@/utils/auth/google-oauth";

export default function LoginPageRoot() {
  return (
    <Suspense>
      <LoginPage />
    </Suspense>
  );
}

function LoginPage() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [pendingNotice, setPendingNotice] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const googleEnabled = isGoogleAuthEnabled();
  const magicLinkEnabled = isMagicLinkAuthEnabled();

  useEffect(() => {
    if (searchParams.get("pending") === "1") {
      setPendingNotice("Your account was recognized, but portal access is still waiting for administrator approval.");
      setError("");
      return;
    }

    setPendingNotice("");
    const errorParam = searchParams.get("error");
    const errorMessage = searchParams.get("message");

    if (errorParam === "not_authorized") {
      setError("Your email is not authorized for this portal. Contact the administrator to be added.");
    } else if (errorParam === "domain") {
      setError("Only @clsu.edu.ph Google accounts are accepted.");
    } else if (errorParam === "oauth") {
      setError(getGoogleOAuthErrorMessage(errorMessage));
    } else if (errorParam === "provisioning") {
      setError("Authentication succeeded, but your account setup needs administrator attention. Please try again shortly or contact the administrator.");
    } else {
      setError("");
    }
  }, [searchParams]);

  const handleMagicLinkSignIn = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!magicLinkEnabled) {
      setError("Email sign-in is currently disabled.");
      return;
    }

    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    setError("");
    setSuccessMessage("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/send-magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(String(data?.error || "Failed to send sign-in link. Please try again."));
        setIsLoading(false);
        return;
      }

      setSuccessMessage(`If ${email} is registered for the portal, a sign-in link is on its way. Check your email and click the link to continue.`);
      setEmail("");
      setIsLoading(false);
    } catch {
      setError("An error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!googleEnabled) {
      setError("Google sign-in is currently disabled.");
      return;
    }

    setError("");
    setSuccessMessage("");
    setIsLoading(true);

    const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    const oauthBaseUrl =
      configuredAppUrl && /^https?:\/\//.test(configuredAppUrl)
        ? configuredAppUrl.replace(/\/$/, "")
        : window.location.origin;

    if (window.location.origin !== oauthBaseUrl) {
      window.location.href = `${oauthBaseUrl}/loginaccesscrrdc2026`;
      return;
    }

    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${oauthBaseUrl}/auth/callback?next=/dashboard`,
          queryParams: {
            hd: "clsu.edu.ph",
            prompt: "select_account",
          },
        },
      });

      if (oauthError) {
        setError(getGoogleOAuthErrorMessage(oauthError.message));
        setIsLoading(false);
      }
    } catch {
      setError("An error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const notice = (tone: "warning" | "error" | "success", text: string) => {
    const styles = {
      warning: { box: "border-amber-200 bg-amber-50 text-amber-900", Icon: AlertTriangle, icon: "text-amber-600" },
      error: { box: "border-red-200 bg-red-50 text-red-800", Icon: XCircle, icon: "text-red-600" },
      success: { box: "border-moss-500/20 bg-sage-100/80 text-moss-950", Icon: CheckCircle2, icon: "text-moss-700" },
    }[tone];
    const { Icon } = styles;
    return (
      <div
        role={tone === "error" ? "alert" : "status"}
        className={`mb-6 flex items-start gap-3 rounded-2xl border p-4 text-sm ${styles.box}`}
      >
        <Icon aria-hidden="true" className={`mt-0.5 h-5 w-5 shrink-0 ${styles.icon}`} />
        <p>{text}</p>
      </div>
    );
  };

  return (
    <div className="studio-backdrop relative isolate min-h-screen overflow-hidden p-3 sm:p-5">
      <div aria-hidden="true" className="studio-grid absolute inset-0 -z-10" />

      <div className="grid min-h-[calc(100vh-1.5rem)] gap-3 sm:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-5">
        {/* Brand panel */}
        <aside className="relative isolate hidden flex-col justify-between overflow-hidden rounded-[2.5rem] bg-moss-950 p-12 text-white lg:flex">
          <div aria-hidden="true" className="absolute -left-32 -top-32 -z-10 h-[28rem] w-[28rem] rounded-full bg-moss-500/30 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-40 right-0 -z-10 h-96 w-96 rounded-full bg-gold-400/10 blur-3xl" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-40 [background-image:linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] [background-size:64px_64px]" />

          <Link href="/" className="flex w-fit items-center gap-3 rounded-full">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/5 backdrop-blur">
              <img src="/images/crrdc.png" alt="" className="h-9 w-9" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight">CRRDC</span>
          </Link>

          <div className="max-w-lg">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[0.6875rem] font-medium uppercase tracking-wider text-white/70">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gold-400" />
              Staff portal
            </span>
            <p className="font-display text-5xl font-semibold leading-[1.05] tracking-tight">
              Crops and Resources Research and <span className="text-moss-500">Development Center</span>
            </p>
            <p className="mt-5 text-lg text-white/60">Central Luzon State University</p>
          </div>

          <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-white/40">Science City of Muñoz, Nueva Ecija</p>
        </aside>

        {/* Sign-in form */}
        <main className="flex flex-col">
          <Link
            href="/"
            className="inline-flex h-11 w-fit items-center gap-2 rounded-full border border-moss-950/10 bg-white/60 px-4 text-sm font-medium text-moss-950 backdrop-blur transition-colors hover:bg-white"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Back to website
          </Link>

          <div className="flex flex-1 items-center justify-center py-10">
            <div className="glass w-full max-w-md rounded-[2rem] p-7 sm:p-10">
              <span className="mb-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-moss-950 shadow-[0_14px_28px_-14px_rgb(18_24_18/0.7)] lg:hidden">
                <img src="/images/crrdc.png" alt="CRRDC Logo" className="h-10 w-10" />
              </span>

              <h1 className="font-display text-4xl font-semibold tracking-tight text-moss-950">
                Sign <span className="text-moss-500">In</span>
              </h1>
              <p className="mb-8 mt-2 text-moss-700">Sign in using your official CLSU account.</p>

          {pendingNotice && notice("warning", pendingNotice)}
          {error && notice("error", error)}
          {successMessage && notice("success", successMessage)}

          {magicLinkEnabled && (
            <form onSubmit={handleMagicLinkSignIn} className="space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-moss-950">
                  Email Address
                </label>
                <div className="relative">
                  <Mail aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-moss-700" />
                  <input
                    type="email"
                    id="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@clsu.edu.ph"
                    disabled={isLoading || !!successMessage}
                    aria-invalid={!!error || undefined}
                    className="h-13 w-full rounded-full border border-moss-950/10 bg-white/75 pl-12 pr-5 text-moss-950 placeholder:text-moss-700/60 focus:border-moss-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-moss-700/20 disabled:cursor-not-allowed disabled:bg-sage-100"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !!successMessage}
                aria-busy={isLoading}
                className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-moss-950 font-medium text-white transition-colors hover:bg-moss-900 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
                {isLoading ? "Sending..." : "Send Sign-In Link"}
              </button>
            </form>
          )}

          {googleEnabled && (
            <>
              {magicLinkEnabled && (
                <div className="my-6 flex items-center gap-4 font-mono text-[0.6875rem] uppercase tracking-wider text-moss-700">
                  <span className="h-px flex-1 bg-moss-950/10" />
                  or
                  <span className="h-px flex-1 bg-moss-950/10" />
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="inline-flex h-13 w-full items-center justify-center gap-3 rounded-full border border-moss-950/10 bg-white/75 font-medium text-moss-950 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z" />
                </svg>
                {isLoading ? "Redirecting to Google..." : "Sign in with Google"}
              </button>
            </>
          )}

          {!magicLinkEnabled && !googleEnabled && (
            <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              All sign-in providers are currently disabled. Please contact the administrator.
            </div>
          )}

              <p className="mt-8 text-center text-xs text-moss-700">
                Only @clsu.edu.ph accounts registered by the administrator can sign in.
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
