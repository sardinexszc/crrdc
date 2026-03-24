
"use client";

import { useCallback, useEffect, useState } from "react";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase/client";
import { canAccessRoute, getDefaultRouteForRole, getEffectiveRoleForAccess, isSuperUser, normalizeUserRole } from "@/utils/auth/rbac";
import { SidebarProvider } from "./contexts/SidebarContext";
import Sidebar from "./components/common/sidebar";
import Header from "./components/common/header";
import Footer from "./components/common/footer";

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  const checkAuth = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setIsAuthorized(false);
        router.push("/");
      } else {
        const { data: profileData } = await supabase
          .from("users")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();

        const { data: employeeProfile } = await supabase
          .from("user_profiles")
          .select("employee_type")
          .eq("user_id", user.id)
          .maybeSingle();

        const role = getEffectiveRoleForAccess(profileData?.role, employeeProfile?.employee_type, user.email);
        const normalizedRole = normalizeUserRole(profileData?.role);
        const hasRouteAccess = canAccessRoute(role, pathname, user.email, profileData?.role);

        if (!hasRouteAccess) {
          setIsAuthorized(false);
          if (normalizedRole === "pending" && !isSuperUser(user.email, profileData?.role)) {
            await supabase.auth.signOut();
            router.replace("/login?pending=1");
            return;
          }
          router.replace(getDefaultRouteForRole(role));
          return;
        }

        setIsAuthorized(true);
      }
    } catch (error) {
      console.error("Auth check error:", error);
      setIsAuthorized(false);
      router.push("/");
    } finally {
      setIsLoading(false);
    }
  }, [router, pathname]);

  useEffect(() => {
    checkAuth();

    // Set up auth state listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event: AuthChangeEvent, session: Session | null) => {
      if (event === "SIGNED_OUT" || !session) {
        setIsAuthorized(false);
        router.push("/");
      } else if (session) {
        setIsAuthorized(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [checkAuth, router]);

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#1e6508] border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Redirect unauthorized users
  if (!isAuthorized) {
    return null; // Will redirect to public page
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen bg-gray-50">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          {children}
          <Footer />
        </div>
      </div>
    </SidebarProvider>
  );
}