import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Read the CRRDC privacy policy covering collection, use, and protection of website-submitted data.",
  alternates: { canonical: "/privacy" },
  openGraph: { type: "website", siteName: "CRRDC, Central Luzon State University", title: "Privacy Policy | CRRDC", description: "Read the CRRDC privacy policy covering collection, use, and protection of website-submitted data.", url: "/privacy" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
