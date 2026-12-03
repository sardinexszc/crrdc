import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Review the terms of service for using CRRDC public website pages, content, and forms.",
  alternates: { canonical: "/terms" },
  openGraph: { type: "website", siteName: "CRRDC, Central Luzon State University", title: "Terms of Service | CRRDC", description: "Review the terms of service for using CRRDC public website pages, content, and forms.", url: "/terms" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
