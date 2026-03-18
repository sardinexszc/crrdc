"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase/client";
import { isClsuEmail, normalizeEmail } from "@/utils/auth/email-domain";
import { isSuperUser, normalizeUserRole } from "@/utils/auth/rbac";

export default function OAuthFinishPage() {
  const router = useRouter();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const finalizeOAuth = async () => {
      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next") || "/dashboard";
      const safeNextPath = nextParam.startsWith("/") ? nextParam : "/dashboard";
      const oauthError = params.get("error_description") || params.get("error");

      if (oauthError) {
        router.replace(`/login?error=oauth&message=${encodeURIComponent(oauthError)}`);
        return;
      }

      let user = null;
      let sessionErrorMessage = "";

      for (let attempt = 0; attempt < 5; attempt += 1) {
        const {
          data: { user: currentUser },
          error,
        } = await supabase.auth.getUser();

        if (currentUser?.email) {
          user = currentUser;
          break;
        }

        if (error?.message) {
          sessionErrorMessage = error.message;
        }

        await new Promise((resolve) => window.setTimeout(resolve, 250));
      }

      if (!user?.email) {
        const fallbackMessage = sessionErrorMessage || "Google sign-in failed.";
        router.replace(`/login?error=oauth&message=${encodeURIComponent(fallbackMessage)}`);
        return;
      }

      const normalizedEmail = normalizeEmail(user.email);
      if (!isClsuEmail(normalizedEmail)) {
        await supabase.auth.signOut();
        router.replace("/login?error=domain");
        return;
      }

      const displayName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        normalizedEmail.split("@")[0];

      const { data: existingUser, error: existingUserError } = await supabase
        .from("users")
        .select("id, role, is_active, full_name")
        .eq("id", user.id)
        .maybeSingle();

      if (existingUserError) {
        await supabase.auth.signOut();
        router.replace("/login?error=provisioning");
        return;
      }

      if (!existingUser) {
        const provisionResponse = await fetch("/api/auth/provision-user", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: user.id,
            email: normalizedEmail,
            fullName: displayName,
            clsuEmail: normalizedEmail,
          }),
        });

        const provisionResult = await provisionResponse.json().catch(() => null);
        if (!provisionResponse.ok || !provisionResult?.ok) {
          await supabase.auth.signOut();
          router.replace("/login?error=provisioning");
          return;
        }

        await supabase.auth.signOut();
        router.replace("/login?pending=1");
        return;
      }

      const nextFullName = existingUser.full_name || displayName;
      const shouldNormalizeLegacyUserRole =
        !isSuperUser(normalizedEmail, existingUser.role) && normalizeUserRole(existingUser.role) === "pending";

      const { error: syncUserError } = await supabase
        .from("users")
        .update({
          email: normalizedEmail,
          full_name: nextFullName,
          ...(shouldNormalizeLegacyUserRole
            ? {
                role: "pending",
                is_active: false,
              }
            : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (syncUserError) {
        await supabase.auth.signOut();
        router.replace("/login?error=provisioning");
        return;
      }

      const effectiveRole = normalizeUserRole(existingUser.role);
      const isApproved = effectiveRole !== "pending" && existingUser.is_active !== false;

      if (!isApproved && !isSuperUser(normalizedEmail, existingUser.role)) {
        await supabase.auth.signOut();
        router.replace("/login?pending=1");
        return;
      }

      router.replace(safeNextPath);
    };

    void finalizeOAuth();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[#1e6508] border-t-transparent" />
        <h1 className="text-lg font-semibold text-gray-900">Completing sign-in</h1>
        <p className="mt-2 text-sm text-gray-600">Please wait while your Google session is being finalized.</p>
      </div>
    </div>
  );
}
