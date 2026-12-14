import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PATHS = [
  "/",
  "/guitars",
  "/in-stock",
  "/services",
  "/services/guitar-repair",
  "/services/tools-equipment",
  "/gallery",
  "/custom-build",
  "/build-process",
  "/how-to-build",
  "/about",
  "/contact",
];

function siteOrigin() {
  const value = String(process.env.VITE_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
  return value || "https://example.com";
}

function loc(origin, path, lang) {
  const url = new URL(path, `${origin}/`);
  if (lang === "vi") url.searchParams.set("lang", "vi");
  return url.toString();
}

function urlset(origin) {
  const lastmod = new Date().toISOString().slice(0, 10);
  const body = PATHS.map((path) => {
    const en = loc(origin, path, "en");
    const vi = loc(origin, path, "vi");
    return `  <url>
    <loc>${en}</loc>
    <lastmod>${lastmod}</lastmod>
    <xhtml:link rel="alternate" hreflang="en" href="${en}" />
    <xhtml:link rel="alternate" hreflang="vi" href="${vi}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${en}" />
  </url>
  <url>
    <loc>${vi}</loc>
    <lastmod>${lastmod}</lastmod>
    <xhtml:link rel="alternate" hreflang="en" href="${en}" />
    <xhtml:link rel="alternate" hreflang="vi" href="${vi}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${en}" />
  </url>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`;
}

const origin = siteOrigin();
const xml = urlset(origin);
await writeFile(join(ROOT, "public/sitemap.xml"), xml);
console.info(`Wrote public/sitemap.xml for ${origin}`);
