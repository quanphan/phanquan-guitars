import { SITE_NAME } from "./site.js";

const ROUTES = [
  { test: (path) => path === "/", key: "home" },
  { test: (path) => path === "/guitars", key: "guitars" },
  { test: (path) => path.startsWith("/guitars/"), key: "guitarDetail" },
  { test: (path) => /^\/series\//.test(path), key: "seriesDetail" },
  { test: (path) => path === "/in-stock", key: "inStock" },
  { test: (path) => path.startsWith("/in-stock/"), key: "stockDetail" },
  { test: (path) => path === "/services", key: "services" },
  { test: (path) => path.startsWith("/services/"), key: "serviceDetail" },
  { test: (path) => path === "/gallery", key: "gallery" },
  { test: (path) => path.startsWith("/gallery/"), key: "galleryDetail" },
  { test: (path) => path === "/custom-build", key: "customBuild" },
  { test: (path) => path === "/build-process", key: "buildProcess" },
  { test: (path) => path === "/how-to-build", key: "howToBuild" },
  { test: (path) => path === "/about", key: "about" },
  { test: (path) => path === "/contact", key: "contact" },
];

export function seoRouteKey(pathname) {
  return ROUTES.find((route) => route.test(pathname))?.key || "fallback";
}

export function formatSeoTitle(pageTitle, { isHome = false } = {}) {
  const title = String(pageTitle || "").trim();
  if (!title) return SITE_NAME;
  if (isHome || title.includes(SITE_NAME)) return title;
  return `${title} | ${SITE_NAME}`;
}

export function routeSeoCopy(t, pathname) {
  const key = seoRouteKey(pathname);
  const title = t(`seo.${key}.title`);
  const description = t(`seo.${key}.description`);
  const missingTitle = title === `seo.${key}.title`;
  const missingDescription = description === `seo.${key}.description`;
  return {
    key,
    title: missingTitle ? t("seo.fallback.title") : title,
    description: missingDescription ? t("seo.fallback.description") : description,
  };
}
