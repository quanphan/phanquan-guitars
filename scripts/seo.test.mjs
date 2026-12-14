import assert from "node:assert/strict";
import test from "node:test";
import { formatSeoTitle, seoRouteKey } from "../src/seo/pageMeta.js";
import { languageHref, shouldNoindexPath } from "../src/seo/site.js";
import { graphJsonLd, productJsonLd, serviceJsonLd } from "../src/seo/jsonLd.js";
import { tFor } from "../src/i18n/translations.js";
import { isSearchCrawler } from "../src/i18n/language.js";
import { collectSitemapPaths, renderSitemapXml } from "../src/seo/sitemap.js";
import { productSeoDescription } from "../src/seo/productMeta.js";

test("route keys map public pages and keep admin noindexed", () => {
  assert.equal(seoRouteKey("/"), "home");
  assert.equal(seoRouteKey("/guitars"), "guitars");
  assert.equal(seoRouteKey("/guitars/abc"), "guitarDetail");
  assert.equal(seoRouteKey("/series/offset"), "seriesDetail");
  assert.equal(seoRouteKey("/in-stock/slug"), "stockDetail");
  assert.equal(seoRouteKey("/services/guitar-repair"), "serviceDetail");
  assert.equal(seoRouteKey("/how-to-build"), "howToBuild");
  assert.equal(shouldNoindexPath("/admin/services"), true);
  assert.equal(shouldNoindexPath("/cart/request"), true);
  assert.equal(shouldNoindexPath("/guitars"), false);
});

test("titles stay unique per language and do not invent product prices in schema", () => {
  assert.match(tFor("en", "seo.home.title"), /Custom Electric Guitars/);
  assert.match(tFor("vi", "seo.home.title"), /guitar điện custom/);
  assert.notEqual(tFor("en", "seo.services.title"), tFor("en", "seo.guitars.title"));
  assert.equal(formatSeoTitle("Custom Guitars"), "Custom Guitars | PhanQuan Guitars");
  assert.equal(productJsonLd({ name: "Offset", price: null, currency: "USD" }).offers, undefined);
  assert.equal(productJsonLd({ name: "Offset", price: 1200, currency: "USD" }).offers.price, "1200");
  assert.equal(serviceJsonLd({ name: "Setup" })["@type"], "Service");
  assert.equal(graphJsonLd([null, { "@type": "WebSite" }])["@graph"].length, 1);
  assert.match(languageHref("/about", "vi", "https://example.com"), /lang=vi/);
  assert.equal(languageHref("/about", "en", "https://example.com"), "https://example.com/about");
});

test("dynamic sitemap includes published products and bilingual hreflang, not drafts", () => {
  const xml = renderSitemapXml(
    collectSitemapPaths({
      products: [
        { id: "aaa", name: "Offset", status: "published", productType: "custom-order", updatedAt: "2026-01-02" },
        { id: "bbb", slug: "sold-bass", status: "draft", productType: "ready-stock" },
        { id: "ccc", slug: "in-stock-t", status: "published", productType: "ready-stock", updatedAt: "2026-02-03T10:00:00.000Z" },
      ],
      series: [{ id: "s1", slug: "pq-offset", isActive: true }],
      services: [{ slug: "guitar-repair", isActive: true, linkMode: "details" }, { slug: "3d-design-cnc", linkMode: "contact" }],
      serviceItems: [
        { slug: "guitar-setup-fretwork", isActive: true, updatedAt: "2026-03-01" },
        { slug: "hidden-setup", isActive: false },
      ],
      gallery: [{ id: "g1", status: "published" }, { id: "g2", status: "draft" }],
    }),
    "https://phanquanguitars.com",
  );
  assert.match(xml, /\/guitars\/aaa/);
  assert.match(xml, /\/in-stock\/in-stock-t/);
  assert.doesNotMatch(xml, /sold-bass/);
  assert.match(xml, /\/series\/pq-offset/);
  assert.match(xml, /\/services\/guitar-repair/);
  assert.match(xml, /\/services\/guitar-setup-fretwork/);
  assert.doesNotMatch(xml, /hidden-setup/);
  assert.doesNotMatch(xml, /3d-design-cnc/);
  assert.match(xml, /\/gallery\/g1/);
  assert.doesNotMatch(xml, /\/gallery\/g2/);
  assert.match(xml, /hreflang="vi"/);
  assert.match(xml, /lang=vi/);
  assert.equal(xml.includes("/guitars/aaa"), true);
  assert.equal(isSearchCrawler("Mozilla/5.0 (compatible; Googlebot/2.1)"), true);
  assert.equal(isSearchCrawler("Mozilla/5.0"), false);
  assert.equal(productSeoDescription({ description: "Handmade offset." }), "Handmade offset.");
  assert.equal(productSeoDescription({ descriptionDetail: "<p>Neck and body.</p>" }), "Neck and body.");
});
