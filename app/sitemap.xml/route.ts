import { PUBLIC_ROUTES, SITE_URL } from "@/utils/seo/site";

// XML sitemap for search engines. Served as a route handler because the
// app/sitemap.ts convention clashes with the human-readable /sitemap page.
export const dynamic = "force-static";

export function GET() {
  const lastmod = new Date().toISOString();
  const urls = PUBLIC_ROUTES.map(
    (route) =>
      `  <url>\n    <loc>${SITE_URL}${route.path === "/" ? "/" : route.path}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${route.changeFrequency}</changefreq>\n    <priority>${route.priority}</priority>\n  </url>`
  ).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
