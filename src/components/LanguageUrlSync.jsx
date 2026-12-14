import { useEffect, useRef } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import {
  applyLanguageSearchParams,
  languageFromHistorySearch,
  languageSearchNeedsUpdate,
} from "../i18n/languageUrl.js";
import { shouldNoindexPath } from "../seo/site.js";

export default function LanguageUrlSync() {
  const { language, setLanguage } = useLanguage();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const skipWriteFromHistory = useRef(false);

  useEffect(() => {
    function onPopState() {
      skipWriteFromHistory.current = true;
      setLanguage(languageFromHistorySearch(new URLSearchParams(window.location.search)));
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [setLanguage]);

  useEffect(() => {
    if (skipWriteFromHistory.current) {
      skipWriteFromHistory.current = false;
      return;
    }
    if (shouldNoindexPath(pathname)) return;
    if (!languageSearchNeedsUpdate(params, language)) return;
    setParams(applyLanguageSearchParams(params, language), { replace: true });
  }, [language, params, pathname, setParams]);

  return null;
}
