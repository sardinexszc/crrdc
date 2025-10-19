import ScrollToTop from "./components/common/scroll-to-top";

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
