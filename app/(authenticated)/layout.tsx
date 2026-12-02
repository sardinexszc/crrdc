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
import { NavMenuProvider } from "./contexts/NavMenuContext";
import { PortalSessionProvider, type PortalSession } from "./contexts/PortalSessionContext";
import Header from "./components/common/header";
import MobileNav from "./components/common/mobile-nav";

// Pages render a scrolling <main>. The header and the mobile tab bar float over
// it, so give that <main> room at the top and bottom.
const MAIN_SPACING = "[&>main]:pt-20 sm:[&>main]:pt-24 [&>main]:pb-28 lg:[&>main]:pb-12";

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
      <div className="portal-backdrop flex h-screen flex-col" aria-busy="true">
        <div className="flex items-center justify-between px-3 pt-3 sm:px-5 lg:px-8 lg:pt-4">
          <div className="h-11 w-11 rounded-full bg-brand-950/80" />
          <div className="glass-bar hidden h-[3.25rem] w-[26rem] rounded-full lg:block" />
          <div className="flex gap-2">
            <div className="h-11 w-11 rounded-full bg-brand-950/80" />
            <div className="h-11 w-11 rounded-full bg-brand-950/80" />
          </div>
        </div>
        <div className="mx-auto w-full max-w-[90rem] space-y-4 p-4 sm:p-6 lg:px-8">
          <div className="h-10 w-56 animate-pulse rounded-full bg-white/60" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="glass h-32 animate-pulse rounded-[1.75rem]" />
            ))}
          </div>
          <div className="glass h-72 animate-pulse rounded-[1.75rem]" />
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
      <NavMenuProvider>
        <div className="portal-shell portal-backdrop relative flex h-screen flex-col overflow-hidden">
          <Header />
          <div className={`flex min-h-0 flex-1 flex-col ${MAIN_SPACING}`}>{children}</div>
          <MobileNav />
        </div>
      </NavMenuProvider>
    </PortalSessionProvider>
  );
}
