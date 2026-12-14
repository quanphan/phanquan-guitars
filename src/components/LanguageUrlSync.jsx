import { useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { shouldNoindexPath } from "../seo/site.js";

export default function LanguageUrlSync() {
  const { language, setLanguage } = useLanguage();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    const fromUrl = params.get("lang");
    if ((fromUrl === "en" || fromUrl === "vi") && fromUrl !== language) {
      setLanguage(fromUrl);
    }
  }, [params, language, setLanguage]);

  useEffect(() => {
    if (shouldNoindexPath(pathname)) return;
    const current = params.get("lang");
    const desired = language === "vi" ? "vi" : null;
    if (desired && current === desired) return;
    if (!desired && !current) return;
    const next = new URLSearchParams(params);
    if (desired) next.set("lang", desired);
    else next.delete("lang");
    setParams(next, { replace: true });
  }, [language, params, pathname, setParams]);

  return null;
}
