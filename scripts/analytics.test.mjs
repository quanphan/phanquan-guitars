import assert from "node:assert/strict";
import test from "node:test";
import {
  countryFlag,
  normalizeTrackPath,
  resetTrackDedupe,
  shouldTrackPath,
} from "../src/data/analyticsTrack.js";

test("public page tracking skips admin routes and ignores repeat renders", () => {
  resetTrackDedupe();
  assert.equal(normalizeTrackPath("/admin/analytics"), "");
  assert.equal(normalizeTrackPath("/guitars/"), "/guitars");
  assert.equal(shouldTrackPath("/services", 1000), true);
  assert.equal(shouldTrackPath("/services", 1500), false);
  assert.equal(shouldTrackPath("/contact", 1600), true);
  assert.equal(countryFlag("VN"), "🇻🇳");
  assert.equal(countryFlag("ZZ"), "");
});
