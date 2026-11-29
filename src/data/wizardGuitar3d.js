import {
  choiceFinishIsTransparent,
  choiceFinishKeepsWoodGrain,
  choiceFinishMetallic,
  choiceFinishTint,
  choiceWoodStainMultiply,
  foldChoiceText,
} from "./choiceSwatch.js";
import { selectionAliases } from "./wizardSelection.js";
import { choiceImageSrc } from "./wizardCatalog.js";

/**
 * Mesh name conventions for workshop GLBs. Real models must be inspected
 * and listed per entry — these are fallbacks only when a registry row omits
 * `meshes`.
 */
export const DEFAULT_MESH_SLOTS = {
  body: ["Body", "body", "BodyMesh", "Body_back", "Body_front"],
  top: ["BodyTop", "Body_top", "Body-top", "Top", "top", "TopMesh"],
  neck: ["Neck", "neck", "NeckMesh"],
  fretboard: [
    "Fretboard",
    "Fingerboard",
    "Necktop",
    "NeckTop",
    "Neck_top",
    "Neck-top",
    "fretboard",
    "fingerboard",
  ],
  headstock: ["Headstock", "headstock"],
  pickups: ["Pickup", "Pickups", "pickup"],
  bridge: ["Bridge", "bridge"],
  hardware: ["Hardware", "Tuners", "Tuner", "tuners", "Knobs", "hardware"],
};

export const GUITAR_3D_SLOTS = Object.keys(DEFAULT_MESH_SLOTS);

/** PBR scalars only — not textures. Applied when a GLB is actually loaded. */
export const FINISH_SHEEN_PRESETS = {
  gloss: { roughness: 0.14, clearcoat: 0.72, clearcoatRoughness: 0.1 },
  satin: { roughness: 0.42, clearcoat: 0.22, clearcoatRoughness: 0.28 },
  matte: { roughness: 0.78, clearcoat: 0.04, clearcoatRoughness: 0.55 },
  "open-pore": { roughness: 0.7, clearcoat: 0, clearcoatRoughness: 1 },
};

export const DEFAULT_3D_CAMERA = {
  front: { position: [1.15, 0.58, 1.55], target: [0, 0.32, 0] },
  back: { position: [-1.15, 0.58, -1.55], target: [0, 0.32, 0] },
};

/** Studio backdrop so dark finishes stay visible against the page charcoal. */
export const GUITAR_PREVIEW_STUDIO = "#d4cfc6";

/**
 * Distance that keeps the camera-facing AABB in view.
 * size.x/size.y are world extents after any preview rotation (Y up, look along Z).
 */
export function frameGuitarCamera({
  width = 1,
  height = 1,
  fovDeg = 32,
  size = { x: 1, y: 1, z: 1 },
  padding = 1.2,
  side = "front",
} = {}) {
  const objectWidth = Math.max(Number(size.x) || 0, Number(size.z) || 0, 0.01);
  const objectHeight = Math.max(Number(size.y) || 0, 0.01);
  const fov = (Number(fovDeg) || 32) * (Math.PI / 180);
  const aspect = Math.max((Number(width) || 1) / Math.max(Number(height) || 1, 1), 0.05);
  const half = Math.tan(fov / 2);
  const distance = Math.max(
    (objectHeight / 2) / half,
    (objectWidth / 2) / (half * aspect),
  ) * padding;
  const raw = side === "back" ? [-0.22, 0.06, -1] : [0.22, 0.06, 1];
  const length = Math.hypot(raw[0], raw[1], raw[2]) || 1;
  return {
    distance,
    direction: raw.map((value) => value / length),
    minDistance: distance * 0.48,
    maxDistance: distance * 2.8,
  };
}

/**
 * Shape → GLB registry. Empty until workshop files exist.
 * Example row (do not enable without a real GLB at `url`):
 * {
 *   id: "modern-double-cutaway",
 *   shapeKeys: ["modern-double-cutaway"],
 *   url: "/models/guitars/modern-double-cutaway/model.glb",
 *   meshes: { body: ["Body"], top: ["Top"], neck: ["Neck"], fretboard: ["Fretboard"] },
 * }
 */
export const WIZARD_GUITAR_3D_MODELS = [];

/** Wood PBR maps keyed by option aliases. Empty until unique maps exist. */
export const WIZARD_GUITAR_3D_WOODS = [];

/** Hardware / pickup / bridge maps or metal colors. Empty until assets exist. */
export const WIZARD_GUITAR_3D_HARDWARE = [];

const GLB_EXT = /\.(glb|gltf)(\?.*)?$/i;
const MAP_KEYS = ["map", "albedoMap", "normalMap", "roughnessMap", "metalnessMap", "aoMap"];

function asObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function trimmedString(value) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

function optionAliases(option) {
  return selectionAliases(option, option?.id);
}

export function optionLooksLikeNone(option) {
  if (!option) return true;
  if (option.kind === "none" || asObject(option.attributes).kind === "none") return true;
  const id = String(option.id || option.code || "").toLowerCase();
  return id === "none" || id.endsWith(".none");
}

export function guitar3dSrc(path, resolveUpload) {
  const trimmed = trimmedString(path);
  if (!trimmed) return "";
  return choiceImageSrc(trimmed, resolveUpload);
}

export function optionModelUrl(option) {
  if (!option) return "";
  const attrs = asObject(option.attributes);
  for (const value of [
    option.model3DUrl,
    option.modelPath,
    option.modelGlb,
    option.glb,
    option.gltf,
    attrs.model3DUrl,
    attrs.modelPath,
    attrs.modelGlb,
    attrs.glb,
    attrs.gltf,
  ]) {
    const path = trimmedString(value);
    if (path && GLB_EXT.test(path)) return path;
  }
  return "";
}

function collectMaps(source) {
  const attrs = asObject(source?.attributes);
  const pbr = asObject(source?.pbr || attrs.pbr);
  const maps = {};
  const pools = [source, attrs, pbr];
  for (const pool of pools) {
    for (const key of MAP_KEYS) {
      const path = trimmedString(pool?.[key]);
      if (!path) continue;
      if (key === "albedoMap" && !maps.map) maps.map = path;
      else if (!maps[key === "albedoMap" ? "map" : key]) maps[key === "albedoMap" ? "map" : key] = path;
    }
    const textureMap = trimmedString(pool?.textureMap);
    if (textureMap && !maps.map) maps.map = textureMap;
  }
  return Object.keys(maps).length ? maps : null;
}

function findByKeys(list, option) {
  if (!option || !Array.isArray(list) || list.length === 0) return null;
  const aliases = optionAliases(option);
  return (
    list.find((entry) => {
      const keys = Array.isArray(entry.shapeKeys)
        ? entry.shapeKeys
        : Array.isArray(entry.optionKeys)
          ? entry.optionKeys
          : [entry.id];
      return keys.some((key) => aliases.has(String(key)));
    }) || null
  );
}

export function matchModelForShape(shape, models = WIZARD_GUITAR_3D_MODELS) {
  const registered = findByKeys(models, shape);
  if (registered?.url) {
    return {
      id: registered.id || String([...optionAliases(shape)][0] || "shape"),
      url: registered.url,
      meshes: { ...DEFAULT_MESH_SLOTS, ...asObject(registered.meshes) },
      camera: registered.camera || DEFAULT_3D_CAMERA,
      source: "registry",
    };
  }
  const uploaded = optionModelUrl(shape);
  if (uploaded) {
    return {
      id: String([...optionAliases(shape)][0] || "shape"),
      url: uploaded,
      meshes: { ...DEFAULT_MESH_SLOTS },
      camera: DEFAULT_3D_CAMERA,
      source: "option",
    };
  }
  return null;
}

export function meshMatchScore(meshName, patterns) {
  const name = String(meshName || "").trim().toLowerCase();
  if (!name) return 0;
  let best = 0;
  for (const pattern of patterns || []) {
    const needle = String(pattern || "").trim().toLowerCase();
    if (!needle) continue;
    if (name === needle) return needle.length + 100;
    if (
      name.startsWith(`${needle}_`)
      || name.endsWith(`_${needle}`)
      || name.startsWith(`${needle}-`)
      || name.endsWith(`-${needle}`)
    ) {
      best = Math.max(best, needle.length);
    }
  }
  return best;
}

export function meshNameMatches(meshName, patterns) {
  return meshMatchScore(meshName, patterns) > 0;
}

export function assignMeshesToSlots(meshNames, slots = DEFAULT_MESH_SLOTS) {
  const assigned = {};
  for (const slot of GUITAR_3D_SLOTS) assigned[slot] = [];
  const used = new Set();
  for (const name of meshNames || []) {
    if (used.has(name)) continue;
    let bestSlot = "";
    let bestScore = 0;
    for (const slot of GUITAR_3D_SLOTS) {
      const score = meshMatchScore(name, slots[slot]);
      if (score > bestScore) {
        bestSlot = slot;
        bestScore = score;
      }
    }
    if (!bestSlot) continue;
    assigned[bestSlot].push(name);
    used.add(name);
  }
  return assigned;
}

function sheenFromFinish(finishType) {
  const raw = trimmedString(finishType?.sheen || asObject(finishType?.attributes).sheen).toLowerCase();
  if (raw && FINISH_SHEEN_PRESETS[raw]) return raw;
  return "";
}

function finishColorHex(finishColor) {
  return choiceFinishTint(finishColor);
}

/** Catalog wood hues from existing option ids/names — not a shared grain texture. */
const WOOD_TONES = {
  "gaboon ebony": "#16110e",
  "pale moon ebony": "#cbb892",
  "indian rosewood": "#4a2a22",
  "hard maple": "#ead8b0",
  "flame maple": "#e2c48a",
  "flamed maple": "#e2c48a",
  "spalted maple": "#d8c9a0",
  "roasted maple": "#c4a06a",
  "swamp ash": "#d2c09a",
  "trac viet": "#3a2216",
  "cam viet": "#5c2e1a",
  "buckeye burl": "#a45c32",
  "zebra wood": "#c4a060",
  "quilted maple": "#e0c49a",
  "exotic figured": "#c48a4a",
  purpleheart: "#5a2040",
  rosewood: "#4a2a22",
  mahogany: "#703c28",
  sapele: "#8a4a2e",
  ebony: "#1c1410",
  maple: "#ead8b0",
  alder: "#c4a06a",
  walnut: "#5a3a28",
  teak: "#9c6a38",
  ziricote: "#2c2418",
  exotic: "#b57a40",
  trac: "#3a2216",
  cam: "#5c2e1a",
  ash: "#d2c09a",
};

const WOOD_TONE_KEYS = Object.keys(WOOD_TONES).sort((left, right) => right.length - left.length);

export function woodToneFromOption(option) {
  if (!option) return "";
  const swatch = trimmedString(option.swatch || asObject(option.attributes).swatch);
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(swatch)) return swatch;
  const hay = foldChoiceText(
    [option.id, option.code, option.name, option.label, ...optionAliases(option)].filter(Boolean).join(" "),
  );
  if (!hay) return "";
  for (const key of WOOD_TONE_KEYS) {
    if (hay.includes(foldChoiceText(key))) return WOOD_TONES[key];
  }
  return "";
}

function catalogWoodImage(option) {
  return trimmedString(option?.image || asObject(option?.attributes).image);
}

function woodMapsForOption(option, registered) {
  const fromPbr = collectMaps(registered) || collectMaps(option);
  if (fromPbr) {
    return {
      maps: fromPbr,
      uvRepeat: registered?.uvRepeat || [1, 1],
      wrap: "repeat",
      source: registered ? "registry" : "option-attributes",
    };
  }
  const image = catalogWoodImage(option);
  if (image) {
    return { maps: { map: image }, uvRepeat: [1, 1], wrap: "clamp", source: "catalog-image" };
  }
  return { maps: null, uvRepeat: [1, 1], wrap: "clamp", source: "" };
}

function woodIntent(option, woods, slot, colorOption) {
  const finishTint = finishColorHex(colorOption);
  const keepGrain = choiceFinishKeepsWoodGrain(colorOption);
  const transparent = choiceFinishIsTransparent(colorOption);
  const replaceAlbedo = Boolean(finishTint) && !keepGrain;
  const woodTint = woodToneFromOption(option);
  const metalness = transparent && choiceFinishMetallic(colorOption) ? 0.08 : null;
  if (!option || optionLooksLikeNone(option)) {
    const tint = replaceAlbedo ? finishTint : finishTint;
    return {
      slot,
      applied: Boolean(tint),
      reason: tint ? "part-finish-color" : "none-or-empty",
      tint: tint || "",
      replaceAlbedo,
      metalness,
    };
  }
  const registered = findByKeys(woods, option);
  const mapped = woodMapsForOption(option, registered);
  const tint = replaceAlbedo
    ? finishTint
    : mapped.maps
      ? (transparent && finishTint ? choiceWoodStainMultiply(finishTint) || "#ffffff" : "#ffffff")
      : woodTint || finishTint;
  if (!mapped.maps) {
    return {
      slot,
      applied: Boolean(tint),
      reason: tint ? (replaceAlbedo ? "part-finish-color" : "wood-tone") : "no-pbr-maps",
      optionId: option.id || option.code || "",
      tint: tint || "",
      replaceAlbedo: replaceAlbedo || Boolean(woodTint),
      metalness,
    };
  }
  return {
    slot,
    applied: true,
    reason: mapped.source,
    optionId: option.id || option.code || "",
    maps: mapped.maps,
    uvRepeat: mapped.uvRepeat,
    wrap: mapped.wrap || "clamp",
    tint: tint || "#ffffff",
    replaceAlbedo,
    metalness,
  };
}

function hardwareIntent(option, hardware, slot) {
  if (!option || optionLooksLikeNone(option)) {
    return { slot, applied: false, reason: "none-or-empty" };
  }
  const registered = findByKeys(hardware, option);
  const maps = collectMaps(registered) || collectMaps(option);
  const color = trimmedString(registered?.color || option.swatch);
  const metalness = typeof registered?.metalness === "number" ? registered.metalness : null;
  const roughness = typeof registered?.roughness === "number" ? registered.roughness : null;
  if (!maps && !color) {
    return { slot, applied: false, reason: "no-hardware-asset", optionId: option.id || option.code || "" };
  }
  return {
    slot,
    applied: true,
    reason: registered ? "registry" : "option-attributes",
    optionId: option.id || option.code || "",
    maps,
    color: color || "",
    metalness,
    roughness,
  };
}

export function resolveGuitar3dMaterials(builder = {}, woods = WIZARD_GUITAR_3D_WOODS, hardware = WIZARD_GUITAR_3D_HARDWARE) {
  const sheen = sheenFromFinish(builder.finishType);
  const tint = finishColorHex(builder.finishColor);
  const body = woodIntent(builder.bodyWood, woods, "body", builder.bodyFinishColor);
  const top = optionLooksLikeNone(builder.topWood)
    ? woodIntent(builder.bodyWood, woods, "top", builder.bodyFinishColor)
    : woodIntent(builder.topWood, woods, "top", builder.topFinishColor);
  const neck = woodIntent(builder.neckWood, woods, "neck", builder.neckFinishColor);
  const fretboard = woodIntent(builder.fingerboardWood, woods, "fretboard", builder.fretboardFinishColor);
  return {
    body,
    top,
    neck,
    fretboard,
    headstock: {
      slot: "headstock",
      applied: Boolean(neck.tint),
      reason: neck.tint ? (neck.reason === "wood-tone" ? "wood-tone" : "neck-finish-color") : "no-dedicated-asset",
      tint: neck.tint || "",
      replaceAlbedo: Boolean(neck.replaceAlbedo),
    },
    pickups: hardwareIntent(builder.pickupType, hardware, "pickups"),
    bridge: hardwareIntent(builder.bridge, hardware, "bridge"),
    hardware: hardwareIntent(builder.hardwareFinish || builder.tuner, hardware, "hardware"),
    finish: {
      sheen,
      sheenPreset: sheen ? FINISH_SHEEN_PRESETS[sheen] : null,
      color: tint,
      applied: Boolean(sheen || tint),
    },
  };
}

function resolveMaterialMapUrls(materials, resolveUpload) {
  if (!materials) return materials;
  const next = { ...materials };
  for (const slot of GUITAR_3D_SLOTS) {
    const maps = next[slot]?.maps;
    if (!maps) continue;
    const resolved = {};
    for (const [key, path] of Object.entries(maps)) {
      resolved[key] = guitar3dSrc(path, resolveUpload) || path;
    }
    next[slot] = { ...next[slot], maps: resolved };
  }
  return next;
}

export function resolveGuitar3d(
  builder = {},
  {
    models = WIZARD_GUITAR_3D_MODELS,
    woods = WIZARD_GUITAR_3D_WOODS,
    hardware = WIZARD_GUITAR_3D_HARDWARE,
    resolveUpload,
  } = {},
) {
  const materials = resolveMaterialMapUrls(
    resolveGuitar3dMaterials(builder, woods, hardware),
    resolveUpload,
  );
  const shape = builder.shape;
  if (!shape) {
    return { mode: "fallback-2d", reason: "no-shape", model: null, materials, keys: {} };
  }
  const matched = matchModelForShape(shape, models);
  if (!matched) {
    return {
      mode: "fallback-2d",
      reason: "no-model",
      model: null,
      materials,
      keys: { shape: [...optionAliases(shape)] },
    };
  }
  const url = guitar3dSrc(matched.url, resolveUpload);
  if (!url) {
    return {
      mode: "fallback-2d",
      reason: "no-model",
      model: null,
      materials,
      keys: { shape: [...optionAliases(shape)] },
    };
  }
  return {
    mode: "model",
    reason: "ok",
    model: { ...matched, url },
    materials,
    keys: {
      shape: [...optionAliases(shape)],
      bodyWood: builder.bodyWood ? [...optionAliases(builder.bodyWood)] : [],
      topWood: builder.topWood ? [...optionAliases(builder.topWood)] : [],
      finishType: builder.finishType ? [...optionAliases(builder.finishType)] : [],
      finishColor: builder.finishColor ? [...optionAliases(builder.finishColor)] : [],
    },
  };
}

export function guitar3dMaterialSignature(materials) {
  if (!materials) return "";
  return JSON.stringify({
    body: materials.body,
    top: materials.top,
    neck: materials.neck,
    fretboard: materials.fretboard,
    pickups: materials.pickups,
    bridge: materials.bridge,
    hardware: materials.hardware,
    finish: materials.finish,
  });
}

export const WIZARD_GUITAR_3D_ASSET_SPEC = {
  models: [
    {
      id: "per-body-shape",
      path: "public/models/guitars/<shape-key>/model.glb",
      format: "glTF Binary (.glb)",
      scale: "real-world meters, guitar ~0.9–1.1m long, origin at body center",
      meshes: DEFAULT_MESH_SLOTS,
      notes: "Separate meshes (or material slots) for body, top, neck, fretboard, headstock, pickups, bridge, tuners. Do not merge into one mesh if those parts must change independently.",
    },
  ],
  textures: {
    wood: {
      path: "public/textures/wood/<wood-key>/{albedo,normal,roughness}.jpg",
      size: "2048×2048 max (1024×1024 preferred on mobile)",
      colorSpace: "albedo sRGB; data maps linear",
      unique: "One set per wood species — never reuse alder maps for mahogany.",
    },
    finish: {
      path: "public/textures/finish/<sheen>/ if clearcoat or roughness maps exist",
      fallback: "Sheen currently uses PBR scalars from finishType.sheen (gloss/satin/matte/open-pore).",
    },
    hardware: {
      path: "public/textures/hardware/<finish-key>/{albedo,metalness,roughness}.jpg",
    },
  },
  missingInRepo: {
    glb: true,
    woodPbr: true,
    hardwarePbr: true,
  },
};
