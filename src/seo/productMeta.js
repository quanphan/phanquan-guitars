export function productSeoDescription(product, fallback = "") {
  const short = String(product?.description || "").trim();
  if (short) return clip(short);
  const detail = String(product?.descriptionDetail || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (detail) return clip(detail);
  return String(fallback || "").trim();
}

export function productImageAlt(product, index = 0) {
  const name = String(product?.name || "").trim();
  if (!name) return "";
  return index > 0 ? `${name} (${index + 1})` : name;
}

function clip(value, max = 300) {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trim()}…`;
}
