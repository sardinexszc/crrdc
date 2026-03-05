"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";
import { AppRole, normalizeUserRole } from "@/utils/auth/rbac";

export function useUserRole() {
  const [role, setRole] = useState<AppRole>("pending");
  const [rawRole, setRawRole] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchRole = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setRole("pending");
        setRawRole(null);
        setEmail(null);
        return;
      }

      setEmail(user.email || null);

      const { data } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      setRawRole(data?.role || null);
      setRole(normalizeUserRole(data?.role));
    } catch {
      setRole("pending");
      setRawRole(null);
      setEmail(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRole();
  }, [fetchRole]);

  return {
    role,
    rawRole,
    email,
    isLoading,
    refreshRole: fetchRole,
  };
}
