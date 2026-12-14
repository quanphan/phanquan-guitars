import assert from "node:assert/strict";
import test from "node:test";
import {
  galleryImagesToPayload,
  processStepsToPayload,
  relatedServiceItems,
  serviceHtmlPreviewText,
  serviceIntroText,
  serviceItemPublicPath,
} from "../src/data/services.js";
import { tFor } from "../src/i18n/translations.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("READ FULL DESCRIPTION is the listing card navigation to the service slug", () => {
  const card = readFileSync(join(root, "src/components/services/ServiceItemCard.jsx"), "utf8");
  assert.match(card, /services\.detail\.readMore/);
  assert.match(card, /overflows && copy\.html && href/);
  assert.match(card, /<Link/);
  assert.doesNotMatch(card, /ServiceDescriptionModal/);
  assert.doesNotMatch(card, /VIEW DETAILS/);
  assert.doesNotMatch(card, /<Link to=\{href\} className="transition-colors hover:text-gold">/);
  assert.equal(serviceItemPublicPath({ id: "abc123" }), "/services/abc123");
});

test("detail sections stay empty until CMS content exists", () => {
  assert.equal(serviceIntroText({ html: "<p>Short card copy.</p>" }), "Short card copy.");
  assert.equal(serviceIntroText({ introduction: "<p>Longer workshop intro.</p>", html: "<p>Card.</p>" }), "Longer workshop intro.");
  assert.equal(processStepsToPayload([]).length, 0);
  assert.equal(galleryImagesToPayload([{ path: "" }]).length, 0);
});

test("related services exclude the current item and inactive records", () => {
  const related = relatedServiceItems(
    [
      { id: "a", slug: "neck-setup-full-refret", isActive: true },
      { id: "b", slug: "action-reset", isActive: false },
      { id: "c", slug: "fret-refretting", isActive: true },
      { id: "a", slug: "dup" },
    ],
    "a",
  );
  assert.deepEqual(related.map((item) => item.slug), ["fret-refretting"]);
  assert.equal(serviceItemPublicPath({ slug: "neck-setup-full-refret" }), "/services/neck-setup-full-refret");
});

test("service detail copy is bilingual and listing read-more text is unchanged", () => {
  assert.equal(tFor("en", "services.detail.readMore"), "Read full description");
  assert.equal(tFor("vi", "services.detail.readMore"), "Xem mô tả đầy đủ");
  assert.equal(tFor("en", "services.page.about"), "About This Service");
  assert.equal(tFor("vi", "services.page.about"), "Về dịch vụ này");
  assert.equal(serviceHtmlPreviewText("<p>Neck setup.</p>"), "Neck setup.");
});
