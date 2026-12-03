import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sitemap",
  description: "Navigate key CRRDC public pages and sections from the sitemap.",
  alternates: { canonical: "/sitemap" },
  openGraph: { type: "website", siteName: "CRRDC, Central Luzon State University", title: "Sitemap | CRRDC", description: "Navigate key CRRDC public pages and sections from the sitemap.", url: "/sitemap" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
