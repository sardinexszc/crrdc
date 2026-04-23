"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase/client";

export default function OAuthFinishPage() {
  const router = useRouter();

  useEffect(() => {
    const finalize = async () => {
      const params = new URLSearchParams(window.location.search);
      const nextPath = params.get("next") || "/dashboard";
      const safeNextPath = nextPath.startsWith("/") ? nextPath : "/dashboard";

      const hasCode = Boolean(params.get("code"));
      const hasTokenHash = Boolean(params.get("token_hash") && params.get("type"));

      // If Supabase returned query params, let the canonical callback handle them directly.
      if (hasCode || hasTokenHash) {
        const forwarded = new URLSearchParams(params);
        forwarded.set("next", safeNextPath);
        router.replace(`/auth/callback?${forwarded.toString()}`);
        return;
      }

      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");

      try {
        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (error) {
            throw error;
          }
        }

        let hasUser = false;
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (user?.email) {
            hasUser = true;
            break;
          }

          await new Promise((resolve) => window.setTimeout(resolve, 200));
        }

        if (!hasUser) {
          router.replace("/loginaccesscrrdc2026?error=oauth&message=Unable%20to%20finalize%20email%20sign-in.");
          return;
        }

        router.replace(`/auth/callback?mode=session&next=${encodeURIComponent(safeNextPath)}`);
      } catch {
        router.replace("/loginaccesscrrdc2026?error=oauth&message=Unable%20to%20finalize%20email%20sign-in.");
      }
    };

    void finalize();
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
