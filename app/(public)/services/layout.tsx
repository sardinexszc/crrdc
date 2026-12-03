import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Services",
  description: "Explore CRRDC services and submit service applications through official forms.",
  alternates: { canonical: "/services" },
  openGraph: { type: "website", siteName: "CRRDC, Central Luzon State University", title: "Services | CRRDC", description: "Explore CRRDC services and submit service applications through official forms.", url: "/services" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
