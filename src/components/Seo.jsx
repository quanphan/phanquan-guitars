import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import heroImage from "../assets/guitars/optimized/hero-burl-bass.jpg";
import { usePublicBrandSettings } from "../brand/BrandSettingsContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { applyHead } from "../seo/applyHead.js";
import {
  breadcrumbJsonLd,
  graphJsonLd,
  localBusinessJsonLd,
  organizationJsonLd,
  webSiteJsonLd,
} from "../seo/jsonLd.js";
import { formatSeoTitle, routeSeoCopy } from "../seo/pageMeta.js";
import { languageHref, publicSiteUrl, shouldNoindexPath } from "../seo/site.js";

const SeoOverrideContext = createContext(null);
const DEFAULT_IMAGE = heroImage;

function resolvedImage(image, origin) {
  if (!image) {
    return DEFAULT_IMAGE.startsWith("http") || !origin ? DEFAULT_IMAGE : `${origin}${DEFAULT_IMAGE}`;
  }
  if (image.startsWith("http") || !origin) return image;
  return `${origin}${image.startsWith("/") ? image : `/${image}`}`;
}

function SeoHead({ override }) {
  const { pathname } = useLocation();
  const { t, language } = useLanguage();
  const { settings } = usePublicBrandSettings();
  const origin = publicSiteUrl();
  const copy = routeSeoCopy(t, pathname);
  const isHome = pathname === "/";
  const title = formatSeoTitle(override?.title || copy.title, { isHome });
  const description = override?.description || copy.description;
  const viUrl = languageHref(pathname, "vi", origin);
  const enUrl = languageHref(pathname, "en", origin);
  const canonical = language === "vi" ? viUrl : enUrl;
  const robots =
    override?.robots ||
    (override?.noindex || shouldNoindexPath(pathname) ? "noindex, nofollow" : "index, follow");
  const ogImage = resolvedImage(override?.image, origin);

  const jsonLd = useMemo(() => {
    const sameAs = [
      settings.facebook,
      settings.instagram,
      settings.youtube,
      settings.socialContact?.facebookUrl,
    ].filter(Boolean);
    const extra = override?.jsonLd;
    const nodes = [
      organizationJsonLd({
        url: origin,
        email: settings.email,
        phone: settings.phone,
        sameAs,
      }),
      webSiteJsonLd({ url: origin, language }),
      localBusinessJsonLd({
        url: origin,
        email: settings.email,
        phone: settings.phone,
        workshops: settings.workshops,
      }),
      breadcrumbJsonLd(override?.breadcrumbs, origin, language),
      ...(Array.isArray(extra) ? extra : extra ? [extra] : []),
    ];
    return graphJsonLd(nodes);
  }, [language, origin, override, settings]);

  useEffect(() => {
    return applyHead({
      title,
      description,
      canonical,
      robots,
      ogTitle: title,
      ogDescription: description,
      ogUrl: language === "vi" ? viUrl : enUrl,
      ogImage,
      ogLocale: language === "vi" ? "vi_VN" : "en_US",
      ogLocaleAlt: language === "vi" ? "en_US" : "vi_VN",
      hreflang: [
        { hreflang: "en", href: enUrl },
        { hreflang: "vi", href: viUrl },
        { hreflang: "x-default", href: enUrl },
      ],
      jsonLd,
    });
  }, [canonical, description, enUrl, jsonLd, language, ogImage, robots, title, viUrl]);

  return null;
}

export function SeoManager() {
  const [override, setOverride] = useState(null);
  return (
    <SeoOverrideContext.Provider value={setOverride}>
      <SeoHead override={override} />
    </SeoOverrideContext.Provider>
  );
}

export default function Seo({ title, description, image, robots, jsonLd, breadcrumbs, noindex }) {
  const setOverride = useContext(SeoOverrideContext);
  useEffect(() => {
    if (!setOverride) return undefined;
    setOverride({ title, description, image, robots, jsonLd, breadcrumbs, noindex });
    return () => setOverride(null);
  }, [breadcrumbs, description, image, jsonLd, noindex, robots, setOverride, title]);
  return null;
}
