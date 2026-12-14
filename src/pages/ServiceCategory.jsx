import { Fragment, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import CatalogGridRowDividers from "../components/cards/CatalogGridRowDividers.jsx";
import Button from "../components/Button.jsx";
import PageHeader from "../components/PageHeader.jsx";
import ServiceItemCard from "../components/services/ServiceItemCard.jsx";
import { PRODUCT_GRID_BREAKPOINTS } from "../data/catalogGrid.js";
import { categoryFallbackKey, serviceHtmlPreviewText, serviceLocale } from "../data/services.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { getPublicServiceCategory } from "../services/serviceCatalog.js";
import Seo from "../components/Seo.jsx";
import { serviceItemListJsonLd, serviceJsonLd } from "../seo/jsonLd.js";
import { absoluteUrl, publicSiteUrl } from "../seo/site.js";
import { mediaUrl } from "../config/api.js";

export default function ServiceCategory({
  slug: slugProp,
  status: statusProp,
  category: categoryProp,
  items: itemsProp,
}) {
  const params = useParams();
  const slug = slugProp || params.slug;
  const { t, language } = useLanguage();
  const controlled = statusProp != null;
  const [status, setStatus] = useState(controlled ? statusProp : "loading");
  const [category, setCategory] = useState(controlled ? categoryProp : null);
  const [items, setItems] = useState(controlled ? itemsProp || [] : []);

  useEffect(() => {
    if (controlled) {
      setStatus(statusProp);
      setCategory(categoryProp);
      setItems(itemsProp || []);
      return undefined;
    }
    let cancelled = false;
    setStatus("loading");
    getPublicServiceCategory(slug).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        const fallbackKey = categoryFallbackKey(slug);
        if (result.status === 404 && fallbackKey && fallbackKey !== "cnc") {
          setCategory({ slug, linkMode: "details", translations: {}, fallbackKey });
          setItems([]);
          setStatus("ready");
          return;
        }
        setCategory(null);
        setItems([]);
        setStatus(result.status === 404 ? "missing" : "error");
        return;
      }
      setCategory(result.category);
      setItems(result.items);
      setStatus("ready");
    });
    return () => {
      cancelled = true;
    };
  }, [categoryProp, controlled, itemsProp, slug, statusProp]);

  if (status === "missing") {
    if (slug === "3d-design-cnc") return <Navigate to="/contact" replace />;
    return <Navigate to="/services" replace />;
  }

  const locale = serviceLocale(category, language);
  const key = categoryFallbackKey(slug);
  const title = locale.name || (key ? t(`services.items.${key}.title`) : slug);
  const description = locale.description || "";

  const path = `/services/${slug}`;
  return (
    <>
      <Seo
        title={title}
        description={description || t("seo.serviceDetail.description")}
        image={category?.imagePath ? mediaUrl(category.imagePath) : undefined}
        breadcrumbs={[
          { name: t("nav.home"), path: "/" },
          { name: t("nav.services"), path: "/services" },
          { name: title, path },
        ]}
        jsonLd={[
          serviceJsonLd({
            name: title,
            description: description || t("seo.serviceDetail.description"),
            url: absoluteUrl(path, publicSiteUrl()),
            image: category?.imagePath ? mediaUrl(category.imagePath) : undefined,
          }),
          serviceItemListJsonLd({
            name: title,
            url: absoluteUrl(path, publicSiteUrl()),
            items: items.map((item) => {
              const copy = serviceLocale(item, language);
              const href = item.slug ? `/services/${item.slug}` : "";
              return {
                name: copy.title || item.title,
                description: serviceHtmlPreviewText(copy.html),
                url: href ? absoluteUrl(href, publicSiteUrl()) : undefined,
              };
            }),
          }),
        ]}
      />
      <PageHeader title={title} description={description || t("services.detail.intro")}>
        <div className="mt-8">
          <Link to="/services" className="text-[11px] uppercase tracking-[0.22em] text-gold hover:text-gold-light">
            {t("services.detail.back")}
          </Link>
        </div>
      </PageHeader>

      <section className="page-end">
        <div className="page-follow mx-auto max-w-7xl px-6 lg:px-10">
          {status === "loading" ? (
            <p className="text-sm text-muted">{t("services.detail.loading")}</p>
          ) : null}
          {status === "error" ? (
            <p className="text-sm text-muted">{t("services.detail.error")}</p>
          ) : null}
          {status === "ready" && items.length === 0 ? (
            <p className="text-sm text-muted">{t("services.detail.empty")}</p>
          ) : null}
          {status === "ready" && items.length > 0 ? (
            <div className="grid items-stretch gap-x-8 gap-y-10 overflow-visible md:grid-cols-2 xl:grid-cols-3">
              {items.map((item, index) => (
                <Fragment key={item.id}>
                  <ServiceItemCard item={item} categorySlug={slug} />
                  <CatalogGridRowDividers index={index} count={items.length} breakpoints={PRODUCT_GRID_BREAKPOINTS} />
                </Fragment>
              ))}
            </div>
          ) : null}
          <div className="mt-12">
            <Button to="/contact" variant="outline">
              {t("services.contact")}
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
