import type { Metadata } from "next";
import ScrollToTop from "./components/common/scroll-to-top";

export const metadata: Metadata = {
  title: {
    absolute: "CRRDC | Crops and Resources Research and Development Center, CLSU",
    template: "%s | CRRDC",
  },
  description:
    "Official public website of the Crops and Resources Research and Development Center (CRRDC), Central Luzon State University: research, extension activities, services and products.",
  alternates: { canonical: "/" },
};

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="public-layout">
      {children}
      <ScrollToTop />
    </div>
  );
}
