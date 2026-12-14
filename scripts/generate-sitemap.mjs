import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { collectSitemapPaths, renderSitemapXml } from "../src/seo/sitemap.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function siteOrigin() {
  return String(process.env.VITE_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "") || "https://phanquanguitars.com";
}

function apiOrigin() {
  return String(process.env.SITEMAP_API_ORIGIN || process.env.VITE_API_BASE_URL || process.env.VITE_API_RAILWAY || "")
    .trim()
    .replace(/\/+$/, "");
}

async function readText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { accept: "application/xml, application/json" } });
    if (!response.ok) return null;
    return response.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(url) {
  const text = await readText(url);
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function payloadItems(body) {
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.data?.items)) return body.data.items;
  return [];
}

async function fetchAllProducts(origin) {
  const items = [];
  let page = 1;
  let totalPages = 1;
  do {
    const body = await readJson(`${origin}/api/products?page=${page}&limit=50&sort=manual`);
    const batch = payloadItems(body);
    items.push(...batch);
    totalPages = Number(body?.meta?.totalPages) || 1;
    page += 1;
  } while (page <= totalPages && page <= 40);
  return items;
}

async function fetchGallery(origin) {
  const items = [];
  let page = 1;
  let totalPages = 1;
  do {
    const body = await readJson(`${origin}/api/gallery?page=${page}&limit=50`);
    items.push(...payloadItems(body));
    totalPages = Number(body?.meta?.totalPages) || 1;
    page += 1;
  } while (page <= totalPages && page <= 20);
  return items;
}

async function fetchServiceItems(origin, services) {
  const items = [];
  for (const category of services) {
    if (!category?.slug || category.linkMode === "contact") continue;
    const body = await readJson(`${origin}/api/services/${encodeURIComponent(category.slug)}`);
    const listed = Array.isArray(body?.data?.items) ? body.data.items : [];
    items.push(...listed);
  }
  return items;
}

async function fetchPublicLists(origin) {
  if (!origin) return { products: [], series: [], services: [], serviceItems: [], gallery: [] };
  const [products, series, services, gallery] = await Promise.all([
    fetchAllProducts(origin),
    readJson(`${origin}/api/catalog/series`).then((body) => payloadItems(body)),
    readJson(`${origin}/api/services`).then((body) => payloadItems(body)),
    fetchGallery(origin),
  ]);
  const serviceItems = await fetchServiceItems(origin, services);
  return { products, series, services, serviceItems, gallery };
}

function looksLikeSitemap(xml) {
  return typeof xml === "string" && xml.includes("<urlset") && xml.includes("<loc>");
}

const origin = siteOrigin();
const api = apiOrigin();
const liveXml = api ? await readText(`${api}/api/sitemap.xml`) : null;
const xml = looksLikeSitemap(liveXml)
  ? liveXml
  : renderSitemapXml(collectSitemapPaths(await fetchPublicLists(api)), origin);
await writeFile(join(ROOT, "public/sitemap.xml"), xml.endsWith("\n") ? xml : `${xml}\n`);
const source = looksLikeSitemap(liveXml) ? "API /api/sitemap.xml" : "public list composition";
console.info(`Wrote public/sitemap.xml for ${origin} from ${source}`);
