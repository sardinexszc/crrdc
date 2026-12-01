"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AppRole } from "@/utils/auth/rbac";

export type PortalSession = {
  userId: string;
  email: string | null;
  role: AppRole;
  rawRole: string | null;
  fullName: string | null;
  avatarUrl: string | null;
};

const PortalSessionContext = createContext<PortalSession | null>(null);

// The portal layout loads the signed-in user once and shares it here, so the
// header, navigation and pages don't each query Supabase again.
export function PortalSessionProvider({ value, children }: { value: PortalSession; children: ReactNode }) {
  return <PortalSessionContext.Provider value={value}>{children}</PortalSessionContext.Provider>;
}

export function usePortalSession() {
  const session = useContext(PortalSessionContext);
  if (!session) throw new Error("usePortalSession must be used inside the portal layout");
  return session;
}
