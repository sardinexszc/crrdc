"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type NavMenuContextValue = {
  isMenuOpen: boolean;
  openMenu: () => void;
  closeMenu: () => void;
};

const NavMenuContext = createContext<NavMenuContextValue | undefined>(undefined);

// Open state of the full navigation sheet (opened from the header menu button
// or the "More" tab on small screens).
export function NavMenuProvider({ children }: { children: ReactNode }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const openMenu = useCallback(() => setIsMenuOpen(true), []);
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);
  const value = useMemo(() => ({ isMenuOpen, openMenu, closeMenu }), [isMenuOpen, openMenu, closeMenu]);
  return <NavMenuContext.Provider value={value}>{children}</NavMenuContext.Provider>;
}

export function useNavMenu() {
  const context = useContext(NavMenuContext);
  if (!context) throw new Error("useNavMenu must be used within a NavMenuProvider");
  return context;
}
