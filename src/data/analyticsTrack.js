const VISITOR_KEY = "pq_analytics_vid";
const VISITOR_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const DEDUPE_MS = 2000;

let lastPath = "";
let lastAt = 0;

export function analyticsEnabled(env = import.meta.env) {
  return String(env?.VITE_ANALYTICS_ENABLED ?? "true").trim().toLowerCase() !== "false";
}

export function normalizeTrackPath(pathname) {
  const path = String(pathname || "").split("?")[0].split("#")[0];
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/admin")) return "";
  return path.length > 1 ? path.replace(/\/+$/, "") : "/";
}

export function shouldTrackPath(pathname, now = Date.now()) {
  const path = normalizeTrackPath(pathname);
  if (!path) return false;
  if (path === lastPath && now - lastAt < DEDUPE_MS) return false;
  lastPath = path;
  lastAt = now;
  return true;
}

export function resetTrackDedupe() {
  lastPath = "";
  lastAt = 0;
}

function randomId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

export function readVisitorId(storage = globalThis.localStorage, now = Date.now()) {
  try {
    const raw = storage?.getItem(VISITOR_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed?.id && Number(parsed.createdAt) && now - Number(parsed.createdAt) < VISITOR_TTL_MS) {
      return parsed.id;
    }
    const next = { id: randomId(), createdAt: now };
    storage?.setItem(VISITOR_KEY, JSON.stringify(next));
    return next.id;
  } catch {
    return randomId();
  }
}

export function countryFlag(code) {
  const value = String(code || "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(value) || value === "ZZ") return "";
  return String.fromCodePoint(...[...value].map((char) => 127397 + char.charCodeAt(0)));
}
