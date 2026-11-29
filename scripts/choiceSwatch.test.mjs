import assert from "node:assert/strict";
import test from "node:test";
import {
  choiceFinishIsTransparent,
  choiceFinishKeepsWoodGrain,
  choiceFinishTint,
  choiceSwatchColor,
  choiceSwatchCss,
  choiceWoodStainMultiply,
} from "../src/data/choiceSwatch.js";

test("choice swatch prefers catalog hex and infers paint from the option name", () => {
  assert.equal(choiceSwatchColor({ swatch: "#8b5a2b", name: "Black" }), "#8b5a2b");
  assert.equal(choiceSwatchColor({ id: "black", label: "Black" }), "#171717");
  assert.equal(choiceSwatchColor({ label: "Vintage" }), "#e8dcc8");
  assert.equal(choiceSwatchColor({ label: "Natural wood" }), "#8b5a2b");
  assert.equal(choiceSwatchColor({ label: "Trao đổi thêm" }), "");
  assert.ok(choiceSwatchCss({ label: "Trao đổi thêm" }).backgroundImage.includes("conic-gradient"));
  assert.ok(choiceSwatchCss({ label: "Transparent" }).backgroundImage.includes("linear-gradient"));
  assert.ok(choiceSwatchCss({ label: "Metallic" }).backgroundImage.includes("linear-gradient"));
  assert.equal(choiceSwatchColor({ label: "Solid" }), "#5a5a5a");
  assert.equal(choiceSwatchCss({ label: "Bolt-on" }), null);
});

test("finish tint resolves named catalog colours without a stored hex swatch", () => {
  assert.equal(choiceFinishTint({ label: "Black" }), "#171717");
  assert.equal(choiceFinishTint({ label: "Metallic" }), "#c5c9ce");
  assert.equal(choiceFinishTint({ label: "Vintage" }), "#e8dcc8");
  assert.equal(choiceFinishTint({ swatch: "#8b5a2b", label: "Black" }), "#8b5a2b");
  assert.equal(choiceFinishTint({ label: "Transparent" }), "");
  assert.equal(choiceFinishTint({ label: "Transparent Copper" }), "#c47a48");
  assert.equal(choiceFinishTint({ label: "Transparent Gold" }), "#d4b46a");
  assert.equal(choiceFinishTint({ name: "Transparent Metallic Blue" }), "#5a7aa8");
  assert.equal(choiceFinishKeepsWoodGrain({ label: "Transparent Copper" }), true);
  assert.equal(choiceFinishIsTransparent({ label: "Solid" }), false);
  assert.equal(choiceSwatchColor({ label: "Transparent Copper" }), "#c47a48");
  assert.ok(choiceSwatchCss({ label: "Transparent Gold" }).backgroundImage.includes("#d4b46a"));
  const lifted = choiceWoodStainMultiply("#c47a48");
  assert.match(lifted, /^#[0-9a-f]{6}$/i);
  assert.notEqual(lifted.toLowerCase(), "#c47a48");
});
