"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/utils/supabase/client";
import { getClsuEmailError } from "@/utils/auth/email-domain";
import { getGoogleOAuthErrorMessage } from "@/utils/auth/google-oauth";

export default function LoginPageWrapper() {
  const router = useRouter();
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    const access = sessionStorage.getItem("accessGranted");
    if (!access) {
      router.replace("/access?redirect=login");
    } else {
      setHasAccess(true);
    }
  }, [router]);

  if (!hasAccess) {
    return null;
  }

  return <LoginPage />;
}

function LoginPage() {
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [pendingNotice, setPendingNotice] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get("pending") === "1") {
      setPendingNotice("Your Google account was recognized, but portal access is still waiting for super-admin approval. You will be able to sign in after approval, and the system can notify you by email once the approval email service is configured.");
      setError("");
      return;
    }

    setPendingNotice("");

    const oauthError = searchParams.get("error");
    if (oauthError === "domain") {
      setError(getClsuEmailError());
      return;
    }

    if (oauthError === "provisioning") {
      setError("Google sign-in succeeded, but your portal account could not be prepared. Please contact the administrator.");
      return;
    }

    if (oauthError === "oauth") {
      const rawMessage = searchParams.get("message");
      setError(rawMessage ? decodeURIComponent(rawMessage) : "Google sign-in failed. Please try again.");
      return;
    }

    setError("");
  }, [searchParams]);

  const handleGoogleAuth = async () => {
    setError("");
    setIsLoading(true);

    const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    const oauthBaseUrl = configuredAppUrl && /^https?:\/\//.test(configuredAppUrl)
      ? configuredAppUrl.replace(/\/$/, "")
      : window.location.origin;

    // Ensure PKCE cookies and callback happen on the same canonical domain.
    if (window.location.origin !== oauthBaseUrl) {
      window.location.href = `${oauthBaseUrl}/login`;
      return;
    }

    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${oauthBaseUrl}/auth/finish?next=/dashboard`,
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
    } catch (error: any) {
      setError(getGoogleOAuthErrorMessage(error?.message));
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
          <p className="text-sm text-gray-600">Use your official CLSU Google account to access the portal.</p>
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

        <div className="space-y-4">
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={isLoading}
            className="w-full py-3 border-2 border-gray-200 bg-white text-gray-800 font-semibold rounded-xl hover:border-[#1e6508] hover:bg-gray-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z" />
            </svg>
            {isLoading ? "Redirecting to Google..." : "Continue with Google"}
          </button>

          <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 text-sm text-gray-600">
            Only CLSU employee accounts under `@clsu.edu.ph` are allowed. First-time users will be added to the approval queue automatically.
          </div>
        </div>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-gray-500">Need access?</span>
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/access?redirect=signup"
            className="inline-flex items-center gap-2 text-[#1e6508] hover:text-[#2a8f0c] font-semibold transition-colors group"
          >
            Request access with Google
            <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}
