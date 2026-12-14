import { SITE_NAME, absoluteUrl, publicSiteUrl } from "./site.js";

export function organizationJsonLd({ url, email, phone, sameAs = [] } = {}) {
  const site = url || publicSiteUrl();
  const data = {
    "@type": "Organization",
    name: SITE_NAME,
    url: site || undefined,
  };
  if (email) data.email = email;
  if (phone) data.telephone = phone;
  const links = sameAs.filter(Boolean);
  if (links.length) data.sameAs = links;
  return data;
}

export function webSiteJsonLd({ url, language } = {}) {
  const site = url || publicSiteUrl();
  return {
    "@type": "WebSite",
    name: SITE_NAME,
    url: site || undefined,
    inLanguage: language === "vi" ? "vi" : "en",
  };
}

export function breadcrumbJsonLd(items, origin, language) {
  const list = (items || []).filter((item) => item?.name && item?.path);
  if (!list.length) return null;
  return {
    "@type": "BreadcrumbList",
    itemListElement: list.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: language === "vi"
        ? `${absoluteUrl(item.path, origin)}${item.path.includes("?") ? "&" : "?"}lang=vi`
        : absoluteUrl(item.path, origin),
    })),
  };
}

export function serviceItemListJsonLd({ name, url, items = [] } = {}) {
  const list = items.filter((item) => item?.name);
  if (!list.length) return null;
  return {
    "@type": "ItemList",
    name,
    url,
    numberOfItems: list.length,
    itemListElement: list.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      description: item.description || undefined,
      url: item.url || undefined,
    })),
  };
}

export function productJsonLd({ name, description, images, url, price, currency, availability }) {
  if (!name) return null;
  const data = {
    "@type": "Product",
    name,
    brand: { "@type": "Brand", name: SITE_NAME },
  };
  if (description) data.description = description;
  const imageList = (images || []).filter(Boolean);
  if (imageList.length) data.image = imageList;
  if (url) data.url = url;
  const amount = Number(price);
  if (Number.isFinite(amount) && amount > 0 && currency) {
    data.offers = {
      "@type": "Offer",
      price: String(amount),
      priceCurrency: String(currency).toUpperCase(),
      availability:
        availability === "sold"
          ? "https://schema.org/SoldOut"
          : "https://schema.org/InStock",
      url,
    };
  }
  return data;
}

export function serviceJsonLd({ name, description, url, image }) {
  if (!name) return null;
  const data = {
    "@type": "Service",
    name,
    provider: { "@type": "Organization", name: SITE_NAME },
  };
  if (description) data.description = description;
  if (url) data.url = url;
  if (image) data.image = image;
  return data;
}

export function articleJsonLd({ headline, description, url, image, datePublished, dateModified, author }) {
  if (!headline) return null;
  const data = {
    "@type": "Article",
    headline,
    publisher: { "@type": "Organization", name: SITE_NAME },
    author: author
      ? { "@type": "Person", name: author }
      : { "@type": "Organization", name: SITE_NAME },
  };
  if (description) data.description = description;
  if (url) data.url = url;
  if (image) data.image = image;
  if (datePublished) data.datePublished = datePublished;
  if (dateModified) data.dateModified = dateModified;
  return data;
}

export function localBusinessJsonLd({ url, email, phone, workshops = [] }) {
  const addresses = workshops
    .filter((item) => item?.enabled !== false && String(item?.address || "").trim())
    .map((item) => ({
      "@type": "PostalAddress",
      streetAddress: String(item.address).trim(),
      addressCountry: "VN",
    }));
  if (!addresses.length) return null;
  const data = {
    "@type": "LocalBusiness",
    name: SITE_NAME,
    url: url || publicSiteUrl() || undefined,
    address: addresses.length === 1 ? addresses[0] : addresses,
  };
  if (email) data.email = email;
  if (phone) data.telephone = phone;
  return data;
}

export function graphJsonLd(nodes) {
  const list = (nodes || []).filter(Boolean);
  if (!list.length) return null;
  return {
    "@context": "https://schema.org",
    "@graph": list,
  };
}
