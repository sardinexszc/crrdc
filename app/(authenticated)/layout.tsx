"use client";

import { useEffect, useState } from "react";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase/client";
import {
  canAccessRoute,
  getDefaultRouteForRole,
  getEffectiveRoleForAccess,
  isSuperUser,
  normalizeUserRole,
} from "@/utils/auth/rbac";
import { SidebarProvider } from "./contexts/SidebarContext";
import { PortalSessionProvider, type PortalSession } from "./contexts/PortalSessionContext";
import Sidebar from "./components/common/sidebar";
import Header from "./components/common/header";

export default function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<PortalSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load the signed-in user and role once; listen for sign-out.
  useEffect(() => {
    let cancelled = false;

    const loadSession = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.push("/");
          return;
        }

        const { data: profile } = await supabase
          .from("users")
          .select("role, full_name, avatar_url")
          .eq("id", user.id)
          .maybeSingle();

        if (cancelled) return;

        const rawRole = profile?.role ?? null;
        if (normalizeUserRole(rawRole) === "pending" && !isSuperUser(user.email, rawRole)) {
          await supabase.auth.signOut();
          router.replace("/loginaccesscrrdc2026?pending=1");
          return;
        }

        setSession({
          userId: user.id,
          email: user.email ?? null,
          role: getEffectiveRoleForAccess(rawRole),
          rawRole,
          fullName: profile?.full_name ?? null,
          avatarUrl: profile?.avatar_url ?? null,
        });
      } catch (error) {
        console.error("Auth check error:", error);
        router.push("/");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event: AuthChangeEvent, current: Session | null) => {
      if (event === "SIGNED_OUT" || !current) {
        setSession(null);
        router.push("/");
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [router]);

  const hasRouteAccess = session ? canAccessRoute(session.role, pathname, session.email, session.rawRole) : false;

  // Send users away from pages their role can't open.
  useEffect(() => {
    if (session && !hasRouteAccess) {
      router.replace(getDefaultRouteForRole(session.role));
    }
  }, [session, hasRouteAccess, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen bg-paper" aria-busy="true">
        <div className="hidden w-64 shrink-0 border-r border-line bg-brand-950 lg:block" />
        <div className="flex flex-1 flex-col">
          <div className="h-16 border-b border-line bg-white" />
          <div className="space-y-4 p-6">
            <div className="h-8 w-56 animate-pulse rounded-lg bg-line" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl bg-line/70" />
              ))}
            </div>
            <div className="h-72 animate-pulse rounded-xl bg-line/60" />
          </div>
        </div>
        <span className="sr-only">Loading portal…</span>
      </div>
    );
  }

  if (!session || !hasRouteAccess) {
    return null; // Redirecting.
  }

  return (
    <PortalSessionProvider value={session}>
      <SidebarProvider>
        <div className="flex h-screen bg-paper">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <Header />
            {children}
          </div>
        </div>
      </SidebarProvider>
    </PortalSessionProvider>
  );
}
