const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

const CHECKER = {
  backgroundColor: "#2a2a2a",
  backgroundImage:
    "linear-gradient(45deg,#6b6b6b 25%,transparent 25%),linear-gradient(-45deg,#6b6b6b 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#6b6b6b 75%),linear-gradient(-45deg,transparent 75%,#6b6b6b 75%)",
  backgroundPosition: "0 0,0 4px,4px -4px,-4px 0",
  backgroundSize: "8px 8px",
};

const TRANSPARENT_RE = /\b(transparent|see through|trong suot|clear)\b/;

/** Mid-light stains so they multiply over wood without crushing grain. */
const TRANSPARENT_STAINS = [
  { re: /\b(copper|dong)\b/, color: "#c47a48" },
  { re: /\b(gold|vang)\b/, color: "#d4b46a" },
  { re: /\b(blue|xanh duong)\b/, color: "#5a7aa8" },
  { re: /\b(red|do)\b/, color: "#b45a52" },
  { re: /\b(green|xanh la)\b/, color: "#6a8a5a" },
  { re: /\b(amber)\b/, color: "#d4a05a" },
];

const RULES = [
  {
    re: /\b(metallic|kim loai|metal flake)\b/,
    color: "#c5c9ce",
    css: {
      backgroundImage: "linear-gradient(135deg,#6f757c 0%,#e4e7eb 42%,#9aa1a8 72%,#d5d8dc 100%)",
    },
  },
  {
    re: /\b(trao doi|discuss|custom color|custom colour)\b/,
    css: {
      backgroundImage: "conic-gradient(from 210deg,#c6a15b,#8b5a2b,#ead8b0,#3d2b1f,#c6a15b)",
    },
  },
  {
    re: /\b(sunburst|amber burst)\b/,
    color: "#c48a3a",
    css: {
      backgroundImage: "radial-gradient(circle at 50% 35%,#f0d089 0%,#c48a3a 38%,#5a2e12 78%,#1a100c 100%)",
    },
  },
  { re: /\b(solid|son dac)\b/, color: "#5a5a5a" },
  { re: /\b(vintage white|vintage)\b/, color: "#e8dcc8" },
  { re: /\b(natural wood|natural|go tu nhien)\b/, color: "#8b5a2b" },
  { re: /\b(amber)\b/, color: "#c48a3a" },
  { re: /\b(black|den)\b/, color: "#171717" },
  { re: /\b(white|trang)\b/, color: "#f4f0e6" },
  { re: /\b(cherry|do cherry)\b/, color: "#6b1c1c" },
  { re: /\b(red|do)\b/, color: "#8b1e1e" },
  { re: /\b(blue|xanh duong)\b/, color: "#1e3a5f" },
  { re: /\b(green|xanh la)\b/, color: "#2d4a2b" },
  { re: /\b(gold|vang)\b/, color: "#c6a15b" },
  { re: /\b(silver|bac)\b/, color: "#c5c9ce" },
  { re: /\b(chrome)\b/, color: "#d8dce0" },
  { re: /\b(nickel)\b/, color: "#b7b09f" },
  { re: /\b(copper|dong)\b/, color: "#b87333" },
  { re: /\b(walnut|oc cho)\b/, color: "#5a3a28" },
  { re: /\b(tobacco)\b/, color: "#6e3b1e" },
  { re: /\b(ivory|nga)\b/, color: "#f3efe6" },
  { re: /\b(charcoal)\b/, color: "#2b2b2b" },
];

export function foldChoiceText(text) {
  return String(text ?? "")
    .replace(/đ/gi, "d")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function catalogPaint(swatch) {
  if (typeof swatch !== "string") return null;
  const value = swatch.trim();
  if (!value) return null;
  if (HEX.test(value) || /^(rgb|hsl)a?\(/i.test(value)) return { backgroundColor: value };
  return null;
}

function optionHaystack(option) {
  if (!option || typeof option !== "object") return "";
  return foldChoiceText(
    [option.id, option.value, option.label, option.name, option.code].filter(Boolean).join(" "),
  );
}

function transparentStainFromText(text) {
  if (!TRANSPARENT_RE.test(text)) return "";
  for (const rule of TRANSPARENT_STAINS) {
    if (rule.re.test(text)) return rule.color;
  }
  return "";
}

function transparentSwatchCss(stain) {
  if (!stain) return { ...CHECKER };
  return {
    backgroundColor: stain,
    backgroundImage: `linear-gradient(${stain}4d, ${stain}4d), linear-gradient(115deg,#c4a06a 0%,#ead8b0 48%,#8b5a2b 100%)`,
  };
}

/** Multiply tints closer to white so wood grain stays readable. */
export const WOOD_STAIN_LIFT = 0.74;

export function mixHexTowardWhite(hex, amount = WOOD_STAIN_LIFT) {
  const text = typeof hex === "string" ? hex.trim() : "";
  if (!HEX.test(text)) return "";
  const raw = text.length === 4
    ? `#${text[1]}${text[1]}${text[2]}${text[2]}${text[3]}${text[3]}`
    : text;
  const n = parseInt(raw.slice(1), 16);
  const t = Math.min(1, Math.max(0, Number(amount) || 0));
  const mix = (channel) => Math.round(channel + (255 - channel) * t);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
}

export function choiceWoodStainMultiply(hex) {
  return mixHexTowardWhite(hex, WOOD_STAIN_LIFT);
}

export function choiceFinishIsTransparent(option) {
  return TRANSPARENT_RE.test(optionHaystack(option));
}

export function choiceSwatchCss(option) {
  const fromCatalog = catalogPaint(option?.swatch);
  if (fromCatalog) return fromCatalog;
  const text = optionHaystack(option);
  if (!text) return null;
  if (TRANSPARENT_RE.test(text)) return transparentSwatchCss(transparentStainFromText(text));
  for (const rule of RULES) {
    if (!rule.re.test(text)) continue;
    if (rule.css) return rule.css;
    return { backgroundColor: rule.color };
  }
  return null;
}

export function choiceSwatchColor(option) {
  const css = choiceSwatchCss(option);
  return css?.backgroundColor || "";
}

/** Solid hex for 3D tint. Gradients still resolve to a representative colour. */
export function choiceFinishTint(option) {
  const fromCatalog = trimmedHex(option?.swatch) || trimmedHex(asObject(option?.attributes).swatch);
  if (fromCatalog) return fromCatalog;
  const text = optionHaystack(option);
  if (TRANSPARENT_RE.test(text)) return transparentStainFromText(text);
  const fromCss = trimmedHex(choiceSwatchColor(option));
  if (fromCss) return fromCss;
  if (!text) return "";
  for (const rule of RULES) {
    if (!rule.re.test(text) || !rule.color) continue;
    return rule.color;
  }
  return "";
}

export function choiceFinishKeepsWoodGrain(option) {
  const text = optionHaystack(option);
  if (!text) return false;
  if (TRANSPARENT_RE.test(text)) return true;
  return /\b(natural wood|natural|go tu nhien)\b/.test(text);
}

export function choiceFinishMetallic(option) {
  return /\b(metallic|kim loai|metal flake)\b/.test(optionHaystack(option));
}

function asObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function trimmedHex(value) {
  if (typeof value !== "string") return "";
  const text = value.trim();
  return HEX.test(text) ? text : "";
}
