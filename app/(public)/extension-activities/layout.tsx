import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Extension Activities",
  description: "Browse published CRRDC extension activities, community engagements, and outreach initiatives.",
  alternates: { canonical: "/extension-activities" },
  openGraph: { type: "website", siteName: "CRRDC, Central Luzon State University", title: "Extension Activities | CRRDC", description: "Browse published CRRDC extension activities, community engagements, and outreach initiatives.", url: "/extension-activities" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
