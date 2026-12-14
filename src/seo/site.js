export const SITE_NAME = "PhanQuan Guitars";
export const DEFAULT_OG_LOCALE = "en_US";

export function publicSiteUrl() {
  const fromEnv = String(import.meta.env?.VITE_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (fromEnv) return fromEnv;
  if (typeof window !== "undefined" && window.location?.origin) return window.location.origin;
  return "";
}

export function absoluteUrl(pathname = "/", origin = publicSiteUrl()) {
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (!origin) return path;
  return `${origin}${path}`;
}

export function languageHref(pathname, language, origin = publicSiteUrl()) {
  const url = new URL(absoluteUrl(pathname, origin || "https://example.invalid"));
  if (language === "vi") url.searchParams.set("lang", "vi");
  else url.searchParams.delete("lang");
  const href = `${url.pathname}${url.search}`;
  return origin ? `${origin}${href}` : href;
}

export const NOINDEX_PREFIXES = ["/admin", "/login", "/register", "/account", "/cart"];

export function shouldNoindexPath(pathname) {
  return NOINDEX_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export const PUBLIC_SITEMAP_PATHS = [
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
