import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/Button.jsx";
import PageHeader from "../components/PageHeader.jsx";
import ProductPrice from "../components/ProductPrice.jsx";
import ServiceHtml from "../components/services/ServiceHtml.jsx";
import Seo from "../components/Seo.jsx";
import { mediaUrl } from "../config/api.js";
import { useCart } from "../cart/CartContext.jsx";
import {
  optionGroupLabel,
  optionValueLabel,
  resolveServiceItemPrice,
  serviceHtmlPreviewText,
  serviceItemImagePaths,
  serviceItemPublicPath,
  serviceLocale,
} from "../data/services.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { isCartCategory } from "../services/serviceCart.js";
import { serviceJsonLd } from "../seo/jsonLd.js";
import { absoluteUrl, publicSiteUrl } from "../seo/site.js";

export default function ServiceItemDetail({ item, category }) {
  const { t, language } = useLanguage();
  const copy = serviceLocale(item, language);
  const categoryCopy = serviceLocale(category, language);
  const heading = copy.title || item.title;
  const description = serviceHtmlPreviewText(copy.html);
  const path = serviceItemPublicPath(item);
  const categoryPath = category?.slug ? `/services/${category.slug}` : "/services";
  const images = serviceItemImagePaths(item);
  const groups = Array.isArray(item.optionGroups) ? item.optionGroups : [];
  const [selected, setSelected] = useState(() => groups.map((group) => group.values?.[0]?.id || ""));
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const cartEnabled = isCartCategory(category?.slug);
  const { addItem } = useCart();
  const price = useMemo(() => resolveServiceItemPrice(item, selected), [item, selected]);
  const imageUrl = images[0] ? mediaUrl(images[0]) : undefined;

  async function onAdd() {
    if (!cartEnabled || saving) return;
    setSaving(true);
    setFeedback("");
    const result = await addItem({
      serviceItemId: item.id,
      optionValueIds: selected.filter(Boolean),
      quantity: 1,
    });
    setSaving(false);
    setFeedback(result.ok ? "added" : result.code || "failure");
  }

  return (
    <>
      <Seo
        title={heading}
        description={description || t("seo.serviceDetail.description")}
        image={imageUrl}
        breadcrumbs={[
          { name: t("nav.home"), path: "/" },
          { name: t("nav.services"), path: "/services" },
          { name: categoryCopy.name || category?.name || t("nav.services"), path: categoryPath },
          { name: heading, path },
        ]}
        jsonLd={serviceJsonLd({
          name: heading,
          description: description || t("seo.serviceDetail.description"),
          url: absoluteUrl(path, publicSiteUrl()),
          image: imageUrl,
        })}
      />
      <PageHeader title={heading} description={description || undefined}>
        <div className="mt-8">
          <Link to={categoryPath} className="text-[11px] uppercase tracking-[0.22em] text-gold hover:text-gold-light">
            {t("services.detail.backCategory")}
          </Link>
        </div>
      </PageHeader>
      <section className="page-end">
        <div className="page-follow mx-auto grid max-w-7xl gap-10 px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:px-10">
          <div className="space-y-4">
            {images.map((pathValue, index) => (
              <img
                key={pathValue}
                src={mediaUrl(pathValue)}
                alt={index === 0 ? heading : `${heading} (${index + 1})`}
                className="w-full bg-ink object-contain"
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "low"}
                decoding="async"
              />
            ))}
          </div>
          <div>
            <ServiceHtml html={copy.html} />
            <div className="mt-8 flex min-w-0 flex-wrap items-center justify-between gap-3">
              {price == null ? (
                <p className="text-lg text-gold">{t("cart.priceOnRequest")}</p>
              ) : (
                <ProductPrice product={{ price, currency: item.currency }} className="text-lg text-gold" />
              )}
            </div>
            {groups.length > 0 ? (
              <div className="mt-6 space-y-4">
                {groups.map((group, groupIndex) => {
                  const name = optionGroupLabel(group, language);
                  const values = group.values || [];
                  return (
                    <fieldset key={group.id || name}>
                      <legend className="text-[11px] uppercase tracking-[0.18em] text-gold">{name}</legend>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {values.map((value) => {
                          const active = selected[groupIndex] === value.id;
                          return (
                            <button
                              key={value.id}
                              type="button"
                              aria-pressed={active}
                              className={`border px-3 py-2 text-sm ${
                                active
                                  ? "border-gold bg-gold/15 text-ivory"
                                  : "border-white/15 text-muted hover:border-gold/50 hover:text-ivory"
                              }`}
                              onClick={() => {
                                setSelected((current) =>
                                  current.map((id, index) => (index === groupIndex ? value.id : id)),
                                );
                              }}
                            >
                              {optionValueLabel(value, language)}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>
            ) : null}
            <div className="mt-8 flex flex-wrap gap-4">
              {cartEnabled ? (
                <button
                  type="button"
                  onClick={() => void onAdd()}
                  disabled={saving}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center border border-gold/70 bg-transparent px-3.5 text-[10px] font-medium uppercase tracking-[0.16em] text-ivory transition-colors hover:bg-gold/10 disabled:opacity-50"
                >
                  {saving ? t("cart.adding") : t("cart.add")}
                </button>
              ) : null}
              <Button to="/contact" variant="outline">
                {t("services.detail.requestQuote")}
              </Button>
            </div>
            {cartEnabled && feedback === "added" ? (
              <p className="mt-3 text-sm text-gold" role="status">
                {t("cart.added")}
              </p>
            ) : null}
            {cartEnabled && feedback && feedback !== "added" ? (
              <p className="mt-3 text-sm text-gold" role="alert">
                {t("cart.addFailed")}
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
