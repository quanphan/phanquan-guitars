import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  detectLanguageFromIp,
  getInitialLanguage,
  getStoredLanguage,
  isSearchCrawler,
  persistLanguage,
  shouldSkipIpDetection,
} from "./language.js";
import { tFor } from "./translations.js";

const LanguageContext = createContext(null);

function applyDocumentLang(language) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = language;
  }
}

function languageFromLocation() {
  if (typeof window === "undefined") return null;
  try {
    const value = new URLSearchParams(window.location.search).get("lang");
    return value === "en" || value === "vi" ? value : null;
  } catch {
    return null;
  }
}

export function LanguageProvider({ children, initialLanguage }) {
  const [language, setLanguageState] = useState(() => {
    const fromUrl = languageFromLocation();
    const next = initialLanguage ?? fromUrl ?? getInitialLanguage();
    applyDocumentLang(next);
    return next;
  });
  const manualOverrideRef = useRef(Boolean(languageFromLocation() || getStoredLanguage()));

  useEffect(() => {
    applyDocumentLang(language);
  }, [language]);

  useEffect(() => {
    if (initialLanguage) return;
    if (manualOverrideRef.current) return;
    if (typeof navigator !== "undefined" && isSearchCrawler(navigator.userAgent)) return;
    if (getStoredLanguage()) return;
    if (shouldSkipIpDetection()) return;

    let cancelled = false;

    detectLanguageFromIp().then((detected) => {
      if (cancelled || manualOverrideRef.current || !detected) return;
      if (getStoredLanguage()) return;
      setLanguageState((current) => (current === detected ? current : detected));
    });

    return () => {
      cancelled = true;
    };
  }, [initialLanguage]);

  const setLanguage = useCallback((next) => {
    if (next !== "en" && next !== "vi") return;
    manualOverrideRef.current = true;
    persistLanguage(next);
    applyDocumentLang(next);
    setLanguageState((current) => (current === next ? current : next));
  }, []);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t: (key) => tFor(language, key),
    }),
    [language, setLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
