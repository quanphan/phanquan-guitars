const ATTR = "data-pq-seo";

function findExisting(tag, attrs) {
  if (attrs.rel === "canonical") return document.head.querySelector('link[rel="canonical"]');
  if (attrs.name === "description") return document.head.querySelector('meta[name="description"]');
  if (attrs.name === "robots") return document.head.querySelector('meta[name="robots"]');
  return null;
}

function upsert(tag, id, attrs) {
  if (typeof document === "undefined") return null;
  let node = document.head.querySelector(`${tag}[${ATTR}="${id}"]`) || findExisting(tag, attrs);
  if (!node) {
    node = document.createElement(tag);
    node.setAttribute(ATTR, id);
    document.head.appendChild(node);
  }
  node.setAttribute(ATTR, id);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === "") node.removeAttribute(key);
    else node.setAttribute(key, String(value));
  }
  return node;
}

function removeSeoNodes() {
  if (typeof document === "undefined") return;
  document.head.querySelectorAll(`[${ATTR}]`).forEach((node) => node.remove());
}

export function applyHead({
  title,
  description,
  canonical,
  robots,
  ogTitle,
  ogDescription,
  ogUrl,
  ogImage,
  ogLocale,
  ogLocaleAlt,
  twitterTitle,
  twitterDescription,
  hreflang = [],
  jsonLd,
}) {
  if (typeof document === "undefined") return () => {};
  document.title = title || document.title;

  if (description) upsert("meta", "description", { name: "description", content: description });
  upsert("link", "canonical", { rel: "canonical", href: canonical || "" });
  upsert("meta", "robots", { name: "robots", content: robots || "index, follow" });
  upsert("meta", "og-type", { property: "og:type", content: jsonLd?.["@graph"]?.some((n) => n["@type"] === "Article") ? "article" : "website" });
  upsert("meta", "og-site", { property: "og:site_name", content: "PhanQuan Guitars" });
  upsert("meta", "og-title", { property: "og:title", content: ogTitle || title || "" });
  upsert("meta", "og-description", { property: "og:description", content: ogDescription || description || "" });
  upsert("meta", "og-url", { property: "og:url", content: ogUrl || canonical || "" });
  if (ogImage) {
    upsert("meta", "og-image", { property: "og:image", content: ogImage });
  }
  upsert("meta", "og-locale", { property: "og:locale", content: ogLocale || "en_US" });
  if (ogLocaleAlt) upsert("meta", "og-locale-alt", { property: "og:locale:alternate", content: ogLocaleAlt });
  upsert("meta", "twitter-card", { name: "twitter:card", content: "summary_large_image" });
  upsert("meta", "twitter-title", { name: "twitter:title", content: twitterTitle || title || "" });
  upsert("meta", "twitter-description", { name: "twitter:description", content: twitterDescription || description || "" });
  if (ogImage) upsert("meta", "twitter-image", { name: "twitter:image", content: ogImage });

  hreflang.forEach((item) => {
    if (!item?.hreflang || !item.href) return;
    upsert("link", `hreflang-${item.hreflang}`, { rel: "alternate", hreflang: item.hreflang, href: item.href });
  });

  const gsc = String(import.meta.env?.VITE_GSC_VERIFICATION ?? "").trim();
  if (gsc) upsert("meta", "gsc", { name: "google-site-verification", content: gsc });

  let script = document.head.querySelector(`script[${ATTR}="jsonld"]`);
  if (jsonLd) {
    if (!script) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute(ATTR, "jsonld");
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(jsonLd);
  } else if (script) {
    script.remove();
  }

  return removeSeoNodes;
}
