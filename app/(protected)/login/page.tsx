"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginPageWrapper() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    const access = sessionStorage.getItem("accessGranted");
    if (!access) {
      const currentParams = searchParams.toString();
      const redirect = currentParams ? `login?${currentParams}` : "login";
      router.replace(`/access?redirect=${encodeURIComponent(redirect)}`);
    } else {
      setHasAccess(true);
    }
  }, [router, searchParams]);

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

  useEffect(() => {
    if (searchParams.get("pending") === "1") {
      setPendingNotice("Your account was recognized, but portal access is still waiting for super-admin approval. You will be able to sign in after approval, and the system can notify you by email once approval is granted.");
      setError("");
      return;
    }

    setPendingNotice("");
    setError("");
  }, [searchParams]);

  const handleMagicLinkSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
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

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to send sign-in link. Please try again.");
        setIsLoading(false);
        return;
      }

      setSuccessMessage(`Sign-in link sent to ${email}. Check your email and click the link to sign in.`);
      setEmail("");
      setIsLoading(false);
    } catch (error: any) {
      setError(error?.message || "An error occurred. Please try again.");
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
          <p className="text-sm text-gray-600">Enter your email to receive a secure sign-in link.</p>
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
              placeholder="employee@organization.com"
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

          <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 text-sm text-gray-600">
            Only employee emails are allowed. Check your email for a secure sign-in link. The link expires in 24 hours.
          </div>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-gray-500">Don't have access?</span>
          </div>
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-600">
            Contact your administrator to request access.
          </p>
        </div>
      </div>
    </div>
  );
}
