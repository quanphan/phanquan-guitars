import assert from "node:assert/strict";
import test from "node:test";
import {
  applyLanguageSearchParams,
  languageFromHistorySearch,
  languageSearchNeedsUpdate,
  shouldReadLanguageFromUrlChange,
  urlLangParam,
} from "../src/i18n/languageUrl.js";
import { languageHref } from "../src/seo/site.js";
import { tFor } from "../src/i18n/translations.js";

function params(search) {
  return new URLSearchParams(search);
}

test("selecting EN removes lang=vi and keeps other query params", () => {
  const next = applyLanguageSearchParams(params("lang=vi&series=offset"), "en");
  assert.equal(next.get("lang"), null);
  assert.equal(next.get("series"), "offset");
  assert.equal(languageSearchNeedsUpdate(params("lang=vi"), "en"), true);
  assert.equal(languageSearchNeedsUpdate(params(""), "en"), false);
});

test("selecting VI adds lang=vi and keeps other query params", () => {
  const next = applyLanguageSearchParams(params("series=offset"), "vi");
  assert.equal(next.get("lang"), "vi");
  assert.equal(next.get("series"), "offset");
  assert.equal(languageSearchNeedsUpdate(params(""), "vi"), true);
  assert.equal(languageSearchNeedsUpdate(params("lang=vi"), "vi"), false);
});

test("EN never uses ?lang=en in URLs", () => {
  const stripped = applyLanguageSearchParams(params("lang=en"), "en");
  assert.equal(stripped.get("lang"), null);
  assert.equal(languageHref("/guitars", "en", "https://phanquanguitars.com"), "https://phanquanguitars.com/guitars");
  assert.equal(
    languageHref("/guitars", "vi", "https://phanquanguitars.com"),
    "https://phanquanguitars.com/guitars?lang=vi",
  );
});

test("stale ?lang=vi must not win over an EN selection (Phase 3 regression)", () => {
  const staleVi = params("lang=vi");
  assert.equal(urlLangParam(staleVi), "vi");
  assert.equal(shouldReadLanguageFromUrlChange({ source: "replace" }), false);
  assert.equal(shouldReadLanguageFromUrlChange({ source: "push" }), false);
  const written = applyLanguageSearchParams(staleVi, "en");
  assert.equal(written.get("lang"), null);
  assert.equal(tFor("en", "services.intro.title"), "Workshop Services");
  assert.equal(tFor("vi", "services.intro.title"), "Dịch vụ xưởng");
});

test("browser Back/Forward applies URL language from popstate only", () => {
  assert.equal(shouldReadLanguageFromUrlChange({ source: "popstate" }), true);
  assert.equal(languageFromHistorySearch(params("lang=vi")), "vi");
  assert.equal(languageFromHistorySearch(params("")), "en");
  assert.equal(languageFromHistorySearch(params("lang=en")), "en");
});

test("language switch keeps product and service pathnames in the href helpers", () => {
  const product = "/guitars/6ad6d49b2c2093bb4787bebf";
  const service = "/services/guitar-setup-fretwork";
  assert.equal(languageHref(product, "en", "https://x.test"), `https://x.test${product}`);
  assert.equal(languageHref(product, "vi", "https://x.test"), `https://x.test${product}?lang=vi`);
  assert.equal(languageHref(service, "en", "https://x.test"), `https://x.test${service}`);
  assert.equal(languageHref(service, "vi", "https://x.test"), `https://x.test${service}?lang=vi`);
});
