"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/utils/supabase/client";
import { isGoogleAuthEnabled, isMagicLinkAuthEnabled } from "@/utils/auth/provider-flags";
import { getGoogleOAuthErrorMessage } from "@/utils/auth/google-oauth";

function LoginPageWrapper() {
  const router = useRouter();
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    const access = sessionStorage.getItem("accessGranted");
    if (!access) {
      router.replace("/access?redirect=loginaccesscrrdc2026");
    } else {
      setHasAccess(true);
    }
  }, [router]);

  if (!hasAccess) {
    return null;
  }

  return <LoginPage />;
}

export default function LoginPageRoot() {
  return (
    <Suspense>
      <LoginPageWrapper />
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

      setSuccessMessage(`Sign-in link sent to ${email}. Check your email and click the link to continue.`);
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1e6508] via-[#2a8f0c] to-[#fbd502] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 animate-[slideUp_0.5s_ease-out]">
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-[#1e6508] to-[#fbd502] rounded-full blur-xl opacity-30 animate-pulse"></div>
            <img
              src="/images/crrdc.png"
              alt="CRRDC Logo"
              className="relative h-16 w-16 object-contain"
            />
          </div>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Sign In</h1>
          <p className="text-sm text-gray-600">Sign in using your official CLSU account.</p>
        </div>

        {pendingNotice && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg animate-[fadeIn_0.3s_ease-out]">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.981-1.742 2.981H4.419c-1.53 0-2.492-1.647-1.743-2.98l5.58-9.92zM11 13a1 1 0 10-2 0 1 1 0 002 0zm-1-6a1 1 0 00-1 1v3a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-amber-900">{pendingNotice}</p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg animate-[fadeIn_0.3s_ease-out]">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-red-800">{error}</p>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg animate-[fadeIn_0.3s_ease-out]">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-sm text-green-800">{successMessage}</p>
            </div>
          </div>
        )}

        {magicLinkEnabled && (
          <form onSubmit={handleMagicLinkSignIn} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@clsu.edu.ph"
                disabled={isLoading || !!successMessage}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e6508] focus:border-transparent outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || !!successMessage}
              className="w-full py-3 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white font-semibold rounded-xl hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Sending..." : "Send Sign-In Link"}
            </button>
          </form>
        )}

        {googleEnabled && (
          <>
            {magicLinkEnabled && (
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-gray-500">or</span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isLoading}
              className="w-full py-3 border-2 border-gray-200 bg-white text-gray-800 font-semibold rounded-xl hover:border-[#1e6508] hover:bg-gray-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z" />
              </svg>
              {isLoading ? "Redirecting to Google..." : "Sign in with Google"}
            </button>
          </>
        )}

        {!magicLinkEnabled && !googleEnabled && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            All sign-in providers are currently disabled. Please contact the administrator.
          </div>
        )}

        <p className="mt-6 text-center text-xs text-gray-400">
          Only @clsu.edu.ph accounts registered by the administrator can sign in.
        </p>

      </div>
    </div>
  );
}
