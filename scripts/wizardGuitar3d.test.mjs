import assert from "node:assert/strict";
import test from "node:test";
import { choiceWoodStainMultiply } from "../src/data/choiceSwatch.js";
import {
  assignMeshesToSlots,
  frameGuitarCamera,
  guitar3dSrc,
  matchModelForShape,
  meshNameMatches,
  optionLooksLikeNone,
  optionModelUrl,
  resolveGuitar3d,
  resolveGuitar3dMaterials,
  woodToneFromOption,
  WIZARD_GUITAR_3D_ASSET_SPEC,
  WIZARD_GUITAR_3D_MODELS,
  WIZARD_GUITAR_3D_WOODS,
} from "../src/data/wizardGuitar3d.js";

const models = [
  {
    id: "modern-double-cutaway",
    shapeKeys: ["modern-double-cutaway", "mdc"],
    url: "/models/guitars/modern-double-cutaway/model.glb",
    meshes: { body: ["Body"], top: ["Top"], neck: ["Neck"] },
  },
];

const woods = [
  {
    id: "alder",
    optionKeys: ["alder"],
    map: "/textures/wood/alder/albedo.jpg",
    normalMap: "/textures/wood/alder/normal.jpg",
    roughnessMap: "/textures/wood/alder/roughness.jpg",
  },
  {
    id: "flamed-maple",
    optionKeys: ["flamed-maple", "maple-flame"],
    map: "/textures/wood/flamed-maple/albedo.jpg",
  },
];

const hardware = [
  {
    id: "black",
    optionKeys: ["black"],
    color: "#1a1a1a",
    metalness: 0.85,
    roughness: 0.35,
  },
];

test("repo has no registered 3D models or wood PBR maps yet", () => {
  assert.equal(WIZARD_GUITAR_3D_MODELS.length, 0);
  assert.equal(WIZARD_GUITAR_3D_WOODS.length, 0);
  assert.equal(WIZARD_GUITAR_3D_ASSET_SPEC.missingInRepo.glb, true);
});

test("without a mapped GLB the preview stays on the 2D fallback", () => {
  const resolved = resolveGuitar3d({
    shape: { id: "modern-double-cutaway", name: "Modern Double Cutaway" },
    bodyWood: { id: "alder", name: "Alder" },
  });
  assert.equal(resolved.mode, "fallback-2d");
  assert.equal(resolved.reason, "no-model");
  assert.equal(resolved.model, null);
});

test("shape without selection does not invent a model", () => {
  const resolved = resolveGuitar3d({ bodyWood: { id: "alder" } });
  assert.equal(resolved.mode, "fallback-2d");
  assert.equal(resolved.reason, "no-shape");
});

test("registry maps a body shape to its own GLB and never another shape", () => {
  const matched = matchModelForShape({ id: "modern-double-cutaway" }, models);
  assert.equal(matched.url, "/models/guitars/modern-double-cutaway/model.glb");
  const other = matchModelForShape({ id: "single-cutaway" }, models);
  assert.equal(other, null);
  const resolved = resolveGuitar3d({ shape: { id: "single-cutaway" } }, { models });
  assert.equal(resolved.mode, "fallback-2d");
});

test("uploaded body-shape GLB switches the preview to 3D", () => {
  assert.equal(optionModelUrl({ attributes: { modelPath: "/uploads/shape.jpg" } }), "");
  assert.equal(
    optionModelUrl({ attributes: { model3DUrl: "/uploads/models/mdc.glb" } }),
    "/uploads/models/mdc.glb",
  );
  const resolved = resolveGuitar3d(
    { shape: { id: "mdc", model3DUrl: "/uploads/models/mdc.glb" } },
    { resolveUpload: (path) => `https://media.test${path}` },
  );
  assert.equal(resolved.mode, "model");
  assert.equal(resolved.reason, "ok");
  assert.equal(resolved.model.source, "option");
  assert.equal(resolved.model.url, "https://media.test/uploads/models/mdc.glb");

  const fromAttributes = resolveGuitar3d({
    shape: { id: "offset", attributes: { model3DUrl: "/uploads/models/offset.glb" } },
  });
  assert.equal(fromAttributes.mode, "model");
  assert.equal(fromAttributes.model.url, "/uploads/models/offset.glb");
});

test("part finish colors tint matching 3D slots before a global Colour is chosen", () => {
  const materials = resolveGuitar3dMaterials({
    bodyWood: { id: "alder" },
    neckWood: { id: "maple" },
    bodyFinishColor: { id: "natural-wood", swatch: "#8b5a2b" },
    neckFinishColor: { id: "natural-dark-figure", swatch: "#3d2b1f" },
  });
  assert.equal(materials.body.tint, "#c4a06a");
  assert.equal(materials.body.applied, true);
  assert.equal(materials.neck.tint, "#ead8b0");
  assert.equal(materials.finish.color, "");
});

test("named finish colours tint even without a hex swatch; top wood stays independent", () => {
  const materials = resolveGuitar3dMaterials({
    bodyWood: { id: "alder" },
    topWood: { id: "maple" },
    neckWood: { id: "maple" },
    bodyFinishColor: { id: "metallic", name: "Metallic" },
    topFinishColor: { id: "metallic", name: "Metallic" },
    neckFinishColor: { id: "black", label: "Black" },
    finishColor: { id: "natural-wood", swatch: "#8b5a2b" },
  });
  assert.equal(materials.body.tint, "#c5c9ce");
  assert.equal(materials.body.replaceAlbedo, true);
  assert.equal(materials.top.tint, "#c5c9ce");
  assert.equal(materials.neck.tint, "#171717");
  assert.equal(materials.headstock.tint, "#171717");
  assert.notEqual(materials.body.tint, materials.finish.color);
});

test("transparent finish stains keep wood albedo and multiply a colour", () => {
  const stained = resolveGuitar3dMaterials({
    bodyWood: { id: "alder", image: "/uploads/alder-photo.jpg" },
    topWood: { id: "maple", image: "/uploads/maple-photo.jpg" },
    bodyFinishColor: { name: "Transparent Copper" },
    topFinishColor: { name: "Transparent Metallic Blue" },
  });
  assert.equal(stained.body.replaceAlbedo, false);
  assert.equal(stained.body.maps.map, "/uploads/alder-photo.jpg");
  assert.equal(stained.body.tint, choiceWoodStainMultiply("#c47a48"));
  assert.equal(stained.top.replaceAlbedo, false);
  assert.equal(stained.top.maps.map, "/uploads/maple-photo.jpg");
  assert.equal(stained.top.tint, choiceWoodStainMultiply("#5a7aa8"));
  assert.equal(stained.top.metalness, 0.08);

  const clear = resolveGuitar3dMaterials({
    bodyWood: { id: "alder", image: "/uploads/alder-photo.jpg" },
    bodyFinishColor: { name: "Transparent" },
  });
  assert.equal(clear.body.replaceAlbedo, false);
  assert.equal(clear.body.maps.map, "/uploads/alder-photo.jpg");
  assert.equal(clear.body.tint, "#ffffff");
});

test("catalog wood photos drive body top neck and necktop meshes", () => {
  assert.equal(woodToneFromOption({ id: "alder" }), "#c4a06a");
  assert.equal(woodToneFromOption({ name: "Trắc Việt" }), "#3a2216");
  assert.equal(woodToneFromOption({ label: "Gaboon Ebony" }), "#16110e");
  const materials = resolveGuitar3dMaterials({
    bodyWood: { id: "alder", image: "/uploads/alder-photo.jpg" },
    topWood: { id: "maple", image: "/uploads/maple-photo.jpg" },
    neckWood: { name: "Hard maple", image: "/uploads/neck-maple.jpg" },
    fingerboardWood: { name: "Ebony", image: "/uploads/ebony.jpg" },
    hardwareFinish: { id: "black" },
  });
  assert.equal(materials.body.maps.map, "/uploads/alder-photo.jpg");
  assert.equal(materials.top.maps.map, "/uploads/maple-photo.jpg");
  assert.equal(materials.neck.maps.map, "/uploads/neck-maple.jpg");
  assert.equal(materials.fretboard.maps.map, "/uploads/ebony.jpg");
  assert.deepEqual(materials.body.uvRepeat, [1, 1]);
  assert.equal(materials.body.wrap, "clamp");
  assert.equal(materials.top.wrap, "clamp");
  assert.equal(materials.body.tint, "#ffffff");
  assert.equal(materials.hardware.applied, false);
});

test("registered unique wood maps apply only to the matching option", () => {
  const materials = resolveGuitar3dMaterials(
    {
      bodyWood: { id: "alder" },
      topWood: { id: "quilted-maple" },
      finishType: { id: "conversion-varnish", sheen: "gloss" },
      finishColor: { id: "natural-wood", swatch: "#8b5a2b" },
    },
    woods,
    hardware,
  );
  assert.equal(materials.body.applied, true);
  assert.equal(materials.body.maps.map, "/textures/wood/alder/albedo.jpg");
  assert.equal(materials.body.wrap, "repeat");
  assert.equal(materials.top.maps, undefined);
  assert.equal(materials.top.reason, "wood-tone");
  assert.equal(materials.finish.sheen, "gloss");
  assert.equal(materials.finish.color, "#8b5a2b");
  assert.equal(materials.finish.applied, true);
});

test("none top wood does not apply a top material", () => {
  assert.equal(optionLooksLikeNone({ id: "none", kind: "none" }), true);
  const materials = resolveGuitar3dMaterials({ topWood: { id: "none", kind: "none" } }, woods);
  assert.equal(materials.top.applied, false);
  assert.equal(materials.top.reason, "none-or-empty");
});

test("none top still shows body wood on the front top mesh", () => {
  const materials = resolveGuitar3dMaterials({
    bodyWood: { id: "mahogany", image: "/uploads/mahogany.jpg" },
    topWood: { id: "none", kind: "none" },
  });
  assert.equal(materials.top.maps.map, "/uploads/mahogany.jpg");
});

test("finish sheen is ignored when the catalog value has no preset", () => {
  const materials = resolveGuitar3dMaterials({
    finishType: { sheen: "unknown-coating" },
  });
  assert.equal(materials.finish.sheen, "");
  assert.equal(materials.finish.applied, false);
});

test("downstream shape change drops the previous model", () => {
  const first = resolveGuitar3d({ shape: { id: "modern-double-cutaway" } }, { models });
  assert.equal(first.mode, "model");
  const afterReset = resolveGuitar3d({ shape: null }, { models });
  assert.equal(afterReset.mode, "fallback-2d");
  const otherShape = resolveGuitar3d({ shape: { id: "headless" } }, { models });
  assert.equal(otherShape.mode, "fallback-2d");
  assert.equal(otherShape.reason, "no-model");
});

test("mesh names map to slots without substring false positives", () => {
  assert.equal(meshNameMatches("Body", ["Body"]), true);
  assert.equal(meshNameMatches("body_main", ["body"]), true);
  assert.equal(meshNameMatches("Anybody", ["body"]), false);
  const assigned = assignMeshesToSlots(
    ["Body", "Top", "Neck", "Fretboard", "Bridge", "Tuner_L"],
    {
      body: ["Body"],
      top: ["Top"],
      neck: ["Neck"],
      fretboard: ["Fretboard"],
      headstock: ["Headstock"],
      pickups: ["Pickup"],
      bridge: ["Bridge"],
      hardware: ["Tuner"],
    },
  );
  assert.deepEqual(assigned.body, ["Body"]);
  assert.deepEqual(assigned.top, ["Top"]);
  assert.deepEqual(assigned.hardware, ["Tuner_L"]);
  assert.deepEqual(assigned.pickups, []);
  const named = assignMeshesToSlots(["Body", "Body_top", "Neck", "Neck_top"]);
  assert.deepEqual(named.body, ["Body"]);
  assert.deepEqual(named.top, ["Body_top"]);
  assert.deepEqual(named.neck, ["Neck"]);
  assert.deepEqual(named.fretboard, ["Neck_top"]);
});

test("preview camera pulls back far enough to fit a tall guitar in a portrait frame", () => {
  const portrait = frameGuitarCamera({
    width: 240,
    height: 400,
    fovDeg: 32,
    size: { x: 0.36, y: 1.7, z: 0.12 },
  });
  assert.ok(portrait.distance > 3);
  assert.ok(portrait.minDistance < portrait.distance);
  assert.equal(portrait.direction.length, 3);
});

test("landscape mobile camera fits a guitar lying on X instead of standing on Y", () => {
  const lying = frameGuitarCamera({
    width: 400,
    height: 200,
    fovDeg: 32,
    size: { x: 1.7, y: 0.36, z: 0.12 },
  });
  const upright = frameGuitarCamera({
    width: 400,
    height: 200,
    fovDeg: 32,
    size: { x: 0.36, y: 1.7, z: 0.12 },
  });
  assert.ok(lying.distance < upright.distance);
  assert.ok(lying.distance > 1);
});

test("upload GLB paths go through the media resolver; public models do not", () => {
  assert.equal(
    guitar3dSrc("/uploads/models/a.glb", (path) => `https://media.test${path}`),
    "https://media.test/uploads/models/a.glb",
  );
  assert.equal(
    guitar3dSrc("/models/guitars/mdc/model.glb", (path) => `https://media.test${path}`),
    "/models/guitars/mdc/model.glb",
  );
});
