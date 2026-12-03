import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Products",
  description: "Browse available CRRDC products, including agricultural resources and related offerings.",
  alternates: { canonical: "/products" },
  openGraph: { type: "website", siteName: "CRRDC, Central Luzon State University", title: "Products | CRRDC", description: "Browse available CRRDC products, including agricultural resources and related offerings.", url: "/products" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
