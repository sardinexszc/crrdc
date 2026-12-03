// Public origin of the site, used for canonical URLs, robots.txt and sitemap.xml.
// Order: explicit NEXT_PUBLIC_SITE_URL, Vercel's production domain (set
// automatically on Vercel builds), then the default production alias.
const DEFAULT_SITE_URL = "https://crrdc.vercel.app";

function normalize(origin: string) {
  const withScheme = /^https?:\/\//.test(origin) ? origin : `https://${origin}`;
  return withScheme.replace(/\/+$/, "");
}

export const SITE_URL = normalize(
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || DEFAULT_SITE_URL
);

export const SITE_NAME = "CRRDC";
export const SITE_FULL_NAME = "Crops and Resources Research and Development Center";
export const SITE_DESCRIPTION =
  "Official website of the Crops and Resources Research and Development Center (CRRDC), Central Luzon State University: research, extension activities, services and products.";

// Public pages listed in sitemap.xml.
export const PUBLIC_ROUTES = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/services", changeFrequency: "weekly", priority: 0.8 },
  { path: "/extension-activities", changeFrequency: "weekly", priority: 0.8 },
  { path: "/products", changeFrequency: "weekly", priority: 0.7 },
  { path: "/sitemap", changeFrequency: "monthly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.2 },
] as const;

// Paths that should never appear in search results (login and staff portal).
export const PRIVATE_PATHS = [
  "/loginaccesscrrdc2026",
  "/signup",
  "/access",
  "/auth",
  "/api",
  "/dashboard",
  "/faculties-staff",
  "/user-approvals",
  "/content-management",
  "/document-management",
  "/project-management",
  "/services-management",
  "/extension-activities-management",
  "/products-management",
  "/orders",
  "/settings",
];
