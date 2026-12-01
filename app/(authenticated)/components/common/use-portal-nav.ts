"use client";

import { useMemo } from "react";
import { canAccessRoute } from "@/utils/auth/rbac";
import { usePortalSession } from "../../contexts/PortalSessionContext";
import { PORTAL_NAV } from "./nav-config";

// Menu groups and a flat item list, limited to routes this role may open.
export function usePortalNav() {
  const session = usePortalSession();
  return useMemo(() => {
    const groups = PORTAL_NAV.map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccessRoute(session.role, item.href, session.email, session.rawRole)),
    })).filter((group) => group.items.length > 0);
    return { groups, items: groups.flatMap((group) => group.items) };
  }, [session.role, session.email, session.rawRole]);
}
