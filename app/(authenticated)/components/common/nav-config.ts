import { Briefcase, ClipboardList, FileText, Globe, Home, Settings, ShieldCheck, Users, Wrench, type LucideIcon } from "lucide-react";

export type PortalNavItem = { name: string; href: string; icon: LucideIcon };
export type PortalNavGroup = { label: string; items: PortalNavItem[] };

// Single source for the portal menu. Items are shown only if the signed-in
// role may open them (canAccessRoute), so nobody sees a link that bounces.
export const PORTAL_NAV: PortalNavGroup[] = [
  {
    label: "Overview",
    items: [{ name: "Dashboard", href: "/dashboard", icon: Home }],
  },
  {
    label: "People",
    items: [
      { name: "People Management", href: "/faculties-staff", icon: Users },
      { name: "Portal Access", href: "/user-approvals", icon: ShieldCheck },
    ],
  },
  {
    label: "Records",
    items: [
      { name: "Documents", href: "/document-management", icon: ClipboardList },
      { name: "Projects", href: "/project-management", icon: Briefcase },
    ],
  },
  {
    label: "Website",
    items: [
      { name: "Web Content", href: "/content-management", icon: Globe },
      { name: "Services", href: "/services-management", icon: Wrench },
      { name: "Extension Activities", href: "/extension-activities-management", icon: FileText },
    ],
  },
  {
    label: "System",
    items: [{ name: "System Settings", href: "/settings", icon: Settings }],
  },
];

const isSameOrChild = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

export const findNavItem = (pathname: string) =>
  PORTAL_NAV.flatMap((group) => group.items).find((item) => isSameOrChild(pathname, item.href));

export const isNavItemActive = isSameOrChild;
