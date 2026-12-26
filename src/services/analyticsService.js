import { apiUrl } from "../config/api.js";
import { analyticsEnabled, readVisitorId } from "../data/analyticsTrack.js";

function failure(result, fallback = "failure") {
  if (result.network) return { ok: false, code: "NETWORK", status: result.status };
  if (result.status === 401) return { ok: false, code: "UNAUTHORIZED", status: 401 };
  if (result.status === 403) return { ok: false, code: "FORBIDDEN", status: 403 };
  return {
    ok: false,
    code: result.payload?.error?.code || fallback,
    status: result.status,
  };
}

export async function trackPageView(path) {
  if (!analyticsEnabled() || typeof fetch !== "function") return;
  if (typeof navigator !== "undefined" && navigator.webdriver) return;
  try {
    await fetch(apiUrl("/api/analytics/track"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ path, visitorId: readVisitorId() }),
      keepalive: true,
    });
  } catch {
    // Tracking must never block the public site.
  }
}

function queryString(params) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : "";
}

async function getAdmin(request, path, params) {
  const result = await request(`${path}${queryString(params)}`);
  if (!result.ok || result.payload?.success !== true) return { ...failure(result), data: null, meta: null };
  return { ok: true, code: null, data: result.payload.data, meta: result.payload.meta ?? null };
}

export function getAnalyticsOverview(request, params) {
  return getAdmin(request, "/api/admin/analytics/overview", params);
}

export function getAnalyticsCountries(request, params) {
  return getAdmin(request, "/api/admin/analytics/countries", params);
}

export function getAnalyticsTimeline(request, params) {
  return getAdmin(request, "/api/admin/analytics/timeline", params);
}

export function getAnalyticsTopPages(request, params) {
  return getAdmin(request, "/api/admin/analytics/top-pages", params);
}

export function getAnalyticsCountryOptions(request, params) {
  return getAdmin(request, "/api/admin/analytics/country-options", params);
}
