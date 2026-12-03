import type { NextConfig } from "next";

// Baseline security headers for every response. A full Content-Security-Policy
// is not set yet: the site loads EmailJS, Supabase, Google Maps embeds and
// remote images, and those sources need listing before a CSP can be enforced.
const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

// Login and staff portal pages stay out of search results. The portal layout is a
// client component, so this is sent as a header rather than page metadata.
const PRIVATE_SECTIONS = [
  "loginaccesscrrdc2026",
  "signup",
  "access",
  "auth",
  "dashboard",
  "faculties-staff",
  "user-approvals",
  "content-management",
  "document-management",
  "project-management",
  "services-management",
  "extension-activities-management",
  "products-management",
  "orders",
  "settings",
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    root: __dirname,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...PRIVATE_SECTIONS.flatMap((section) => [
        { source: `/${section}`, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
        { source: `/${section}/:path*`, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      ]),
    ];
  },
};

export default nextConfig;
