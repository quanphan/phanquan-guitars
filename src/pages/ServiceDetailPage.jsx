import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import BackLink from "../components/BackLink.jsx";
import Button from "../components/Button.jsx";
import PageHeader from "../components/PageHeader.jsx";
import ProductPrice from "../components/ProductPrice.jsx";
import ServiceHtml from "../components/services/ServiceHtml.jsx";
import ServiceImageLightbox from "../components/services/ServiceImageLightbox.jsx";
import Seo from "../components/Seo.jsx";
import { mediaUrl } from "../config/api.js";
import { useCart } from "../cart/CartContext.jsx";
import {
  galleryCaption,
  optionGroupLabel,
  optionValueLabel,
  processStepCopy,
  relatedServiceItems,
  resolveServiceItemPrice,
  serviceHtmlPreviewText,
  serviceIntroText,
  serviceItemImagePaths,
  serviceItemPublicPath,
  serviceLocale,
} from "../data/services.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { isCartCategory } from "../services/serviceCart.js";
import { serviceJsonLd } from "../seo/jsonLd.js";
import { absoluteUrl, publicSiteUrl } from "../seo/site.js";

function Section({ eyebrow, title, children }) {
  return (
    <section className="mx-auto max-w-7xl px-6 py-16 lg:px-10">
      {eyebrow ? <p className="text-[11px] uppercase tracking-[0.22em] text-gold">{eyebrow}</p> : null}
      {title ? <h2 className={`${eyebrow ? "mt-4 " : ""}font-display text-3xl tracking-wide text-ivory sm:text-4xl`}>{title}</h2> : null}
      <div className={title ? "mt-8" : ""}>{children}</div>
    </section>
  );
}

export default function ServiceDetailPage({ item, category, related = [] }) {
  const { t, language } = useLanguage();
  const copy = serviceLocale(item, language);
  const heading = copy.title || item.title;
  const intro = serviceIntroText(copy);
  const path = serviceItemPublicPath(item) || `/services/${item.slug || item.id}`;
  const images = serviceItemImagePaths(item);
  const hero = images[0];
  const groups = Array.isArray(item.optionGroups) ? item.optionGroups : [];
  const steps = Array.isArray(item.processSteps) ? [...item.processSteps].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)) : [];
  const gallery = (Array.isArray(item.gallery) ? item.gallery : [])
    .map((entry) => ({
      path: entry.path || entry.imagePath,
      caption: galleryCaption(entry, language),
      alt: galleryCaption(entry, language) || heading,
    }))
    .filter((entry) => entry.path);
  const relatedItems = relatedServiceItems(related, item.id).slice(0, 3);
  const [selected, setSelected] = useState(() => groups.map((group) => group.values?.[0]?.id || ""));
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const cartEnabled = isCartCategory(category?.slug);
  const { addItem } = useCart();
  const price = useMemo(() => resolveServiceItemPrice(item, selected), [item, selected]);
  const imageUrl = hero ? mediaUrl(hero) : undefined;
  const aboutHtml = copy.introduction || copy.html;
  const includedHtml = copy.included;
  const materialsHtml = copy.materials;
  const showMaterials = Boolean(materialsHtml) || groups.length > 0;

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
        description={intro || t("seo.serviceDetail.description")}
        image={imageUrl}
        breadcrumbs={[
          { name: t("nav.home"), path: "/" },
          { name: t("nav.services"), path: "/services" },
          { name: heading, path },
        ]}
        jsonLd={serviceJsonLd({
          name: heading,
          description: intro || t("seo.serviceDetail.description"),
          url: absoluteUrl(path, publicSiteUrl()),
          image: imageUrl,
        })}
      />
      <PageHeader title={heading} description={intro || undefined}>
        <nav className="mt-6 text-[11px] uppercase tracking-[0.18em] text-muted" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-gold">{t("nav.home")}</Link>
          <span className="mx-2 text-ivory/30">/</span>
          <Link to="/services" className="hover:text-gold">{t("nav.services")}</Link>
          <span className="mx-2 text-ivory/30">/</span>
          <span className="text-ivory">{heading}</span>
        </nav>
        <div className="mt-8">
          <BackLink to="/services" label={t("services.detail.back")} />
        </div>
      </PageHeader>

      {hero ? (
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <img
            src={mediaUrl(hero)}
            alt={heading}
            className="aspect-[16/9] w-full bg-ink object-cover"
            fetchPriority="high"
            decoding="async"
          />
        </div>
      ) : null}

      {aboutHtml ? (
        <Section title={t("services.page.about")}>
          <div className="max-w-3xl">
            <ServiceHtml html={aboutHtml} />
          </div>
        </Section>
      ) : null}

      {includedHtml ? (
        <Section title={t("services.page.included")}>
          <div className="max-w-3xl">
            <ServiceHtml html={includedHtml} />
          </div>
        </Section>
      ) : null}

      {showMaterials ? (
        <Section title={t("services.page.materials")}>
          {materialsHtml ? (
            <div className="max-w-3xl">
              <ServiceHtml html={materialsHtml} />
            </div>
          ) : null}
          {groups.length > 0 ? (
            <div className={`max-w-3xl space-y-4 ${materialsHtml ? "mt-8" : ""}`}>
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
        </Section>
      ) : null}

      {steps.length > 0 ? (
        <Section title={t("services.page.process")}>
          <ol className="max-w-3xl space-y-10">
            {steps.map((step, index) => {
              const stepCopy = processStepCopy(step, language);
              if (!stepCopy.title && !stepCopy.description) return null;
              return (
                <li key={step.id || index} className="grid gap-4 sm:grid-cols-[4rem_minmax(0,1fr)]">
                  <p className="font-display text-2xl text-gold">{String(index + 1).padStart(2, "0")}</p>
                  <div>
                    {stepCopy.title ? <h3 className="font-display text-xl text-ivory">{stepCopy.title}</h3> : null}
                    {stepCopy.description ? <p className="mt-2 text-sm leading-relaxed text-muted">{stepCopy.description}</p> : null}
                    {step.imagePath ? (
                      <img src={mediaUrl(step.imagePath)} alt={stepCopy.title || heading} className="mt-4 max-h-72 w-full object-cover" loading="lazy" decoding="async" />
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </Section>
      ) : null}

      {gallery.length > 0 ? (
        <Section title={t("services.page.gallery")}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((entry, index) => (
              <button
                key={`${entry.path}-${index}`}
                type="button"
                className="text-left"
                onClick={() => setLightbox(index)}
              >
                <img src={mediaUrl(entry.path)} alt={entry.alt} className="aspect-[4/3] w-full bg-ink object-cover" loading="lazy" decoding="async" />
                {entry.caption ? <p className="mt-2 text-sm text-muted">{entry.caption}</p> : null}
              </button>
            ))}
          </div>
        </Section>
      ) : null}

      <Section title={t("services.page.timeCost")}>
        <div className="max-w-3xl">
          {copy.duration ? <p className="text-sm leading-relaxed text-muted">{copy.duration}</p> : null}
          {copy.notes ? <p className="mt-4 text-sm leading-relaxed text-muted">{copy.notes}</p> : null}
          <div className="mt-8 flex min-w-0 flex-wrap items-center gap-4">
            {price == null ? (
              <p className="text-lg text-gold">{t("cart.priceOnRequest")}</p>
            ) : (
              <ProductPrice product={{ price, currency: item.currency }} className="text-lg text-gold" />
            )}
          </div>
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
            ) : (
              <Button to="/contact" variant="outline">
                {t("services.detail.requestQuote")}
              </Button>
            )}
            {cartEnabled ? (
              <Button to="/contact" variant="outline">
                {t("services.detail.requestQuote")}
              </Button>
            ) : null}
          </div>
          {cartEnabled && feedback === "added" ? (
            <p className="mt-3 text-sm text-gold" role="status">{t("cart.added")}</p>
          ) : null}
          {cartEnabled && feedback && feedback !== "added" ? (
            <p className="mt-3 text-sm text-gold" role="alert">{t("cart.addFailed")}</p>
          ) : null}
        </div>
      </Section>

      {relatedItems.length > 0 ? (
        <Section title={t("services.page.related")}>
          <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {relatedItems.map((entry) => {
              const relatedCopy = serviceLocale(entry, language);
              const title = relatedCopy.title || entry.title;
              const href = serviceItemPublicPath(entry);
              const thumb = serviceItemImagePaths(entry)[0];
              if (!href) return null;
              return (
                <li key={entry.id}>
                  <Link to={href} className="group block">
                    {thumb ? (
                      <img src={mediaUrl(thumb)} alt={title} className="aspect-[4/3] w-full bg-ink object-cover" loading="lazy" />
                    ) : null}
                    <h3 className="mt-4 font-display text-xl text-ivory group-hover:text-gold">{title}</h3>
                    {serviceHtmlPreviewText(relatedCopy.html) ? (
                      <p className="mt-2 line-clamp-2 text-sm text-muted">{serviceHtmlPreviewText(relatedCopy.html)}</p>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null}

      {lightbox != null ? (
        <ServiceImageLightbox
          images={gallery}
          index={lightbox}
          onClose={() => setLightbox(null)}
          onMove={(step) => setLightbox((current) => (current + step + gallery.length) % gallery.length)}
        />
      ) : null}
    </>
  );
}
