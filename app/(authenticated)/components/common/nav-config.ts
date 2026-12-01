import { Briefcase, ClipboardList, FileText, Globe, Home, Settings, ShieldCheck, Users, Wrench, type LucideIcon } from "lucide-react";

// `short` is the label used where space is tight (mobile tab bar, nav tooltips).
export type PortalNavItem = { name: string; short: string; href: string; icon: LucideIcon };
export type PortalNavGroup = { label: string; items: PortalNavItem[] };

// Single source for the portal menu. Items are shown only if the signed-in
// role may open them (canAccessRoute), so nobody sees a link that bounces.
export const PORTAL_NAV: PortalNavGroup[] = [
  {
    label: "Overview",
    items: [{ name: "Dashboard", short: "Home", href: "/dashboard", icon: Home }],
  },
  {
    label: "People",
    items: [
      { name: "People Management", short: "People", href: "/faculties-staff", icon: Users },
      { name: "Portal Access", short: "Access", href: "/user-approvals", icon: ShieldCheck },
    ],
  },
  {
    label: "Records",
    items: [
      { name: "Documents", short: "Docs", href: "/document-management", icon: ClipboardList },
      { name: "Projects", short: "Projects", href: "/project-management", icon: Briefcase },
    ],
  },
  {
    label: "Website",
    items: [
      { name: "Web Content", short: "Content", href: "/content-management", icon: Globe },
      { name: "Services", short: "Services", href: "/services-management", icon: Wrench },
      { name: "Extension Activities", short: "Extension", href: "/extension-activities-management", icon: FileText },
    ],
  },
  {
    label: "System",
    items: [{ name: "System Settings", short: "Settings", href: "/settings", icon: Settings }],
  },
];

const isSameOrChild = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

export const findNavItem = (pathname: string) =>
  PORTAL_NAV.flatMap((group) => group.items).find((item) => isSameOrChild(pathname, item.href));

export const isNavItemActive = isSameOrChild;

// Modules shown first in the mobile tab bar (the rest go under "More").
export const MOBILE_TAB_PRIORITY = ["/dashboard", "/document-management", "/project-management", "/faculties-staff"];
