import assert from "node:assert/strict";
import test from "node:test";
import { formatSeoTitle, seoRouteKey } from "../src/seo/pageMeta.js";
import { languageHref, shouldNoindexPath } from "../src/seo/site.js";
import { graphJsonLd, productJsonLd, serviceJsonLd } from "../src/seo/jsonLd.js";
import { tFor } from "../src/i18n/translations.js";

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
