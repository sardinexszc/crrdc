export type AppRole = "administrative" | "information_communication" | "pending";
export type EmployeeType = "academic" | "non_academic" | "contractual" | "part_time" | "others";

const SHARED_ROUTE_PREFIXES = ["/dashboard"];
const SUPER_ONLY_ROUTE_PREFIXES = ["/user-approvals", "/settings"];

const ROLE_ROUTE_PREFIXES: Record<AppRole, string[]> = {
  administrative: ["/document-management", "/faculties-staff"],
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
  if (isSuperUser(email, rawRole)) {
    return [
      ...SHARED_ROUTE_PREFIXES,
      ...SUPER_ONLY_ROUTE_PREFIXES,
      ...ROLE_ROUTE_PREFIXES.administrative,
      ...ROLE_ROUTE_PREFIXES.information_communication,
    ];
  }

  return getAllowedRoutePrefixes(role);
};

export const canAccessRoute = (role: AppRole, pathname: string, email?: string | null, rawRole?: string | null) => {
  if (!isSuperUser(email, rawRole) && SUPER_ONLY_ROUTE_PREFIXES.some((prefix) => startsWithRoutePrefix(pathname, prefix))) {
    return false;
  }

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
