export function urlLangParam(params) {
  const value = typeof params?.get === "function" ? params.get("lang") : params?.lang;
  if (value === "vi" || value === "en") return value;
  return null;
}

export function languageFromHistorySearch(params) {
  return urlLangParam(params) === "vi" ? "vi" : "en";
}

export function applyLanguageSearchParams(params, language) {
  const next = new URLSearchParams(params);
  if (language === "vi") next.set("lang", "vi");
  else next.delete("lang");
  return next;
}

export function languageSearchNeedsUpdate(params, language) {
  const current = urlLangParam(params);
  if (language === "vi") return current !== "vi";
  return current != null;
}

export function shouldReadLanguageFromUrlChange({ source }) {
  return source === "popstate";
}
