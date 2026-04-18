"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OAuthFinishPage() {
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const query = params.toString();
    const separator = query ? "?" : "";
    router.replace(`/auth/callback${separator}${query}`);
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[#1e6508] border-t-transparent" />
        <h1 className="text-lg font-semibold text-gray-900">Redirecting sign-in</h1>
        <p className="mt-2 text-sm text-gray-600">Please wait while we transfer you to the secure callback handler.</p>
      </div>
    </div>
  );
}
