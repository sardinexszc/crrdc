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
      success: { box: "border-brand-100 bg-brand-50 text-brand-900", Icon: CheckCircle2, icon: "text-brand-700" },
    }[tone];
    const { Icon } = styles;
    return (
      <div
        role={tone === "error" ? "alert" : "status"}
        className={`mb-6 flex items-start gap-3 rounded-lg border p-4 text-sm ${styles.box}`}
      >
        <Icon aria-hidden="true" className={`mt-0.5 h-5 w-5 shrink-0 ${styles.icon}`} />
        <p>{text}</p>
      </div>
    );
  };

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative isolate hidden overflow-hidden bg-brand-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-[0.07] [background-image:repeating-linear-gradient(115deg,#fff_0_1px,transparent_1px_28px)]"
        />
        <div aria-hidden="true" className="absolute -bottom-40 -left-40 -z-10 h-[30rem] w-[30rem] rounded-full bg-brand-600/30 blur-3xl" />
        <Link href="/" className="flex w-fit items-center gap-3 rounded-md">
          <img src="/images/crrdc.png" alt="" className="h-11 w-11" />
          <span className="font-serif text-xl font-semibold tracking-wide">CRRDC</span>
        </Link>
        <div className="max-w-md">
          <span aria-hidden="true" className="mb-6 block h-1 w-14 rounded-full bg-gold-400" />
          <p className="font-serif text-4xl font-semibold leading-tight">
            Crops and Resources Research and Development Center
          </p>
          <p className="mt-4 text-lg text-white/75">Central Luzon State University</p>
        </div>
        <p className="text-sm text-white/60">Staff portal</p>
      </aside>

      {/* Sign-in form */}
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2 rounded-md text-sm font-medium text-ink-muted hover:text-brand-800"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to website
        </Link>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <img src="/images/crrdc.png" alt="CRRDC Logo" className="mb-8 h-14 w-14 lg:hidden" />

          <h1 className="font-serif text-3xl font-semibold text-brand-900">Sign In</h1>
          <p className="mt-2 mb-8 text-ink-muted">Sign in using your official CLSU account.</p>

          {pendingNotice && notice("warning", pendingNotice)}
          {error && notice("error", error)}
          {successMessage && notice("success", successMessage)}

          {magicLinkEnabled && (
            <form onSubmit={handleMagicLinkSignIn} className="space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-ink">
                  Email Address
                </label>
                <div className="relative">
                  <Mail aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
                  <input
                    type="email"
                    id="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@clsu.edu.ph"
                    disabled={isLoading || !!successMessage}
                    aria-invalid={!!error || undefined}
                    className="h-12 w-full rounded-lg border border-line bg-white pl-11 pr-4 text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30 disabled:cursor-not-allowed disabled:bg-brand-50"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !!successMessage}
                aria-busy={isLoading}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-700 font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
                {isLoading ? "Sending..." : "Send Sign-In Link"}
              </button>
            </form>
          )}

          {googleEnabled && (
            <>
              {magicLinkEnabled && (
                <div className="my-6 flex items-center gap-4 text-sm text-ink-muted">
                  <span className="h-px flex-1 bg-line" />
                  or
                  <span className="h-px flex-1 bg-line" />
                </div>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-line bg-white font-semibold text-ink transition-colors hover:border-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z" />
                </svg>
                {isLoading ? "Redirecting to Google..." : "Sign in with Google"}
              </button>
            </>
          )}

          {!magicLinkEnabled && !googleEnabled && (
            <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              All sign-in providers are currently disabled. Please contact the administrator.
            </div>
          )}

          <p className="mt-8 text-center text-xs text-ink-muted">
            Only @clsu.edu.ph accounts registered by the administrator can sign in.
          </p>
        </div>
      </main>
    </div>
  );
}
