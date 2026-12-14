import { PRODUCT_TYPES, readProductType } from "../auth/productSpecs.js";
import { isPublicCatalogProduct, publicCatalogSeries, seriesPublicPath } from "../services/guitarSeries.js";
import { publicProductHref } from "../services/productView.js";

export const SITEMAP_STATIC_PATHS = [
  "/",
  "/guitars",
  "/in-stock",
  "/services",
  "/gallery",
  "/custom-build",
  "/build-process",
  "/how-to-build",
  "/about",
  "/contact",
];

export function bilingualSitemapEntries(pathname, lastmod) {
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const date = lastmod ? String(lastmod).slice(0, 10) : undefined;
  return [
    { loc: path, lang: "en", lastmod: date },
    { loc: `${path}${path.includes("?") ? "&" : "?"}lang=vi`, lang: "vi", lastmod: date, canonicalPath: path },
  ];
}

export function sitemapLoc(origin, path) {
  const base = String(origin || "").replace(/\/+$/, "") || "https://phanquanguitars.com";
  if (path.startsWith("http")) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function collectSitemapPaths({ products = [], series = [], services = [], serviceItems = [], gallery = [] } = {}) {
  const seen = new Set();
  const rows = [];

  function add(pathname, lastmod) {
    const path = pathname.startsWith("/") ? pathname.split("?")[0] : `/${pathname}`;
    if (!path || seen.has(path)) return;
    if (path.startsWith("/admin") || path.startsWith("/cart") || path === "/login" || path === "/register") return;
    seen.add(path);
    rows.push(...bilingualSitemapEntries(path, lastmod));
  }

  for (const path of SITEMAP_STATIC_PATHS) add(path);

  for (const item of products) {
    if (!isPublicCatalogProduct(item)) continue;
    const type = readProductType(item);
    if (type !== PRODUCT_TYPES.CUSTOM_ORDER && type !== PRODUCT_TYPES.READY_STOCK) continue;
    const href = publicProductHref({
      ...item,
      productType: type,
      slug: item.slug || item.id,
      id: item.id,
    });
    if (href) add(href, item.updatedAt);
  }

  for (const item of series) {
    if (!publicCatalogSeries([item]).length) continue;
    const href = seriesPublicPath(item);
    if (href) add(href, item.updatedAt);
  }

  for (const item of services) {
    if (!item?.slug || item.isActive === false || item.linkMode === "contact") continue;
    add(`/services/${item.slug}`, item.updatedAt);
  }

  for (const item of serviceItems) {
    if (!item?.slug || item.isActive === false) continue;
    add(`/services/${item.slug}`, item.updatedAt);
  }

  for (const item of gallery) {
    if (!item?.id) continue;
    if (item.status && item.status !== "published") continue;
    add(`/gallery/${item.id}`, item.updatedAt || item.publishedAt);
  }

  return rows;
}

export function renderSitemapXml(entries, origin) {
  const list = Array.isArray(entries) ? entries : [];
  const body = list
    .map((entry) => {
      const loc = sitemapLoc(origin, entry.loc);
      const path = String(entry.canonicalPath || entry.loc).split("?")[0];
      const en = sitemapLoc(origin, path);
      const vi = sitemapLoc(origin, `${path}?lang=vi`);
      const lastmod = entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : "";
      return `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmod}
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(en)}" />
    <xhtml:link rel="alternate" hreflang="vi" href="${escapeXml(vi)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(en)}" />
  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
