export type AppRole = "administrative" | "information_communication" | "pending";
export type EmployeeType = "academic" | "non_academic" | "contractual" | "part_time" | "others";

const SHARED_ROUTE_PREFIXES = ["/dashboard"];

const ROLE_ROUTE_PREFIXES: Record<AppRole, string[]> = {
  administrative: [
    "/faculties-staff",
    "/user-approvals",
    "/content-management",
    "/document-management",
    "/project-management",
    "/services-management",
    "/extension-activities-management",
    "/settings",
    "/orders",
    "/products-management",
  ],
  information_communication: [
    "/faculties-staff",
    "/project-management",
    "/services-management",
    "/extension-activities-management",
  ],
  pending: [],
};

const startsWithRoutePrefix = (pathname: string, prefix: string) => {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
};

const normalizeRawRole = (rawRole?: string | null) =>
  String(rawRole || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

export const normalizeUserRole = (rawRole?: string | null): AppRole => {
  const normalized = normalizeRawRole(rawRole);

  if (["administrative", "admin", "administrator"].includes(normalized)) {
    return "administrative";
  }

  if (["super", "super_admin", "superaccount", "owner", "root"].includes(normalized)) {
    return "administrative";
  }

  if (
    [
      "information_communication",
      "informationandcommunication",
      "information_&_communication",
      "icd",
    ].includes(normalized)
  ) {
    return "information_communication";
  }

  if (["pending", "inactive", "unapproved", "user"].includes(normalized)) {
    return "pending";
  }

  return "pending";
};

export const getRoleDisplayName = (role: AppRole) => {
  if (role === "information_communication") {
    return "Information & Communication";
  }
  if (role === "pending") {
    return "Pending Approval";
  }
  return "Administrative";
};

export const getEffectiveRoleForAccess = (rawRole?: string | null): AppRole => {
  return normalizeUserRole(rawRole);
};

export const getAllowedRoutePrefixes = (role: AppRole) => {
  return [...SHARED_ROUTE_PREFIXES, ...ROLE_ROUTE_PREFIXES[role]];
};

// Role is the single source of truth — no hardcoded email grants.
export const isSuperUser = (_email?: string | null, rawRole?: string | null): boolean => {
  const normalizedRole = normalizeRawRole(rawRole);
  return ["super", "super_admin", "superaccount", "owner", "root"].includes(normalizedRole);
};

export const getAllowedRoutePrefixesForUser = (role: AppRole, email?: string | null, rawRole?: string | null) => {
  const effectiveRole = rawRole ? getEffectiveRoleForAccess(rawRole) : role;
  void email;

  return [...SHARED_ROUTE_PREFIXES, ...ROLE_ROUTE_PREFIXES[effectiveRole]];
};

export const canAccessRoute = (role: AppRole, pathname: string, email?: string | null, rawRole?: string | null) => {
  const allowed = getAllowedRoutePrefixesForUser(role, email, rawRole);
  return allowed.some((prefix) => startsWithRoutePrefix(pathname, prefix));
};

export const getDefaultRouteForRole = (role: AppRole) => {
  if (role === "pending") {
    return "/loginaccesscrrdc2026";
  }
  const roleRoutes = ROLE_ROUTE_PREFIXES[role];
  return roleRoutes[0] || "/dashboard";
};
