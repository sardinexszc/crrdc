"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, FileText, Menu, X, Briefcase, Users, Wrench, Settings, ClipboardList, ShieldCheck, Sprout, UtensilsCrossed } from "lucide-react";
import { useSidebar } from "../../contexts/SidebarContext";
import { canAccessRoute, isSuperUser, SEED_MANAGER_EMAIL, FOOD_MANAGER_EMAIL } from "@/utils/auth/rbac";
import { useUserRole } from "@/utils/hooks/use-user-role";

const superNavigation = [
  { name: "Dashboard", href: "/dashboard", icon: Home },
  { name: "People Management", href: "/faculties-staff", icon: Users },
  { name: "Portal Access", href: "/user-approvals", icon: ShieldCheck },
  { name: "Web Content", href: "/content-management", icon: FileText },
  { name: "Documents", href: "/document-management", icon: ClipboardList },
  { name: "Projects", href: "/project-management", icon: Briefcase },
  { name: "Services", href: "/services-management", icon: Wrench },
  { name: "Extension Activities", href: "/extension-activities-management", icon: FileText },
  { name: "System Settings", href: "/settings", icon: Settings },
];

const memberNavigation = [
  { name: "Dashboard", href: "/dashboard", icon: Home },
  { name: "My Profile", href: "/faculties-staff", icon: Users },
  { name: "Web Content", href: "/content-management", icon: FileText },
  { name: "Documents", href: "/document-management", icon: ClipboardList },
  { name: "Projects", href: "/project-management", icon: Briefcase },
  { name: "Services", href: "/services-management", icon: Wrench },
  { name: "Extension Activities", href: "/extension-activities-management", icon: FileText },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { role, rawRole, email, isLoading } = useUserRole();
  const {
    isCollapsed,
    isMobileOpen,
    setIsMobileOpen,
    toggleSidebar,
    closeMobileSidebar
  } = useSidebar();

  const hasSuperAccess = isSuperUser(email, rawRole);
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const navigation = hasSuperAccess ? superNavigation : memberNavigation;

  // Build email-specific nav items
  const emailNavItems = [];
  if (normalizedEmail === SEED_MANAGER_EMAIL || hasSuperAccess) {
    emailNavItems.push({ name: "Seed Inventory", href: "/seed-inventory", icon: Sprout });
  }
  if (normalizedEmail === FOOD_MANAGER_EMAIL || hasSuperAccess) {
    emailNavItems.push({ name: "Food Products", href: "/food-products", icon: UtensilsCrossed });
  }

  const baseNavigation = navigation.filter((item) => {
    if (isLoading) {
      return item.href === "/dashboard" || item.href === "/faculties-staff";
    }
    return canAccessRoute(role, item.href, email, rawRole);
  });

  // Insert email-specific items after Dashboard
  const visibleNavigation = emailNavItems.length > 0
    ? [
        ...baseNavigation.slice(0, 1),
        ...emailNavItems,
        ...baseNavigation.slice(1),
      ]
    : baseNavigation;

  return (
    <>
      {/* Mobile Menu Button - Open */}
      {!isMobileOpen && (
        <button
          onClick={() => setIsMobileOpen(true)}
          className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-lg hover:bg-gray-50 transition-all duration-200"
        >
          <Menu className="w-6 h-6 text-gray-700" />
        </button>
      )}

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/30 backdrop-blur-sm z-40 animate-fade-in"
          onClick={closeMobileSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`${isCollapsed ? "w-20" : "w-64"
          } fixed lg:sticky top-0 left-0 h-screen bg-white border-r border-gray-200 transition-all duration-300 z-50 shadow-lg ${isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          }`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-200 bg-gradient-to-r from-white to-gray-50">
          {!isCollapsed && (
            <Link href="/dashboard" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shadow-md group-hover:shadow-lg transition-all duration-200 overflow-hidden">
                <img
                  src="/images/crrdc.png"
                  alt="CRRDC Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="animate-fade-in">
                <p className="font-bold text-gray-900 text-sm">CRRDC</p>
                <p className="text-xs text-gray-500">Admin Portal</p>
              </div>
            </Link>
          )}
          
          {/* Desktop Toggle Button */}
          <button
            onClick={toggleSidebar}
            className="hidden lg:block p-2 hover:bg-gray-100 rounded-lg transition-all duration-200 hover:scale-105"
          >
            <Menu className="w-5 h-5 text-gray-600" />
          </button>

          {/* Mobile Close Button */}
          <button
            onClick={closeMobileSidebar}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg bg-white rounded-lg shadow-lg transition-all duration-200 hover:scale-105"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-4 space-y-1 overflow-y-auto h-[calc(100vh-4rem)]">
          {visibleNavigation.map((item, index) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={closeMobileSidebar}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${isActive
                  ? "bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white shadow-md"
                  : "text-gray-700 hover:bg-gray-100 hover:text-[#1e6508]"
                  } ${isCollapsed ? "justify-center" : ""} animate-fade-in`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {!isCollapsed && (
                  <span className="font-medium transition-all duration-200">
                    {item.name}
                  </span>
                )}
                {isActive && !isCollapsed && (
                  <div className="ml-auto w-2 h-2 bg-white rounded-full animate-pulse-slow" />
                )}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}