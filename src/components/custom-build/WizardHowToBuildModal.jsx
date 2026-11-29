import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { defaultLocaleContent, localeFromRecord, splitParagraphs, visibleSections } from "../../data/pageContent.js";
import { getPublicPageContent } from "../../services/pageContentService.js";

const PAGE_KEY = "how-to-build";

export default function WizardHowToBuildModal({ open, t, language, onClose }) {
  const [locale, setLocale] = useState(() => defaultLocaleContent(PAGE_KEY, language));

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setLocale(defaultLocaleContent(PAGE_KEY, language));
    void getPublicPageContent(PAGE_KEY).then((result) => {
      if (cancelled) return;
      setLocale(localeFromRecord(result.document, language, PAGE_KEY));
    });
    return () => {
      cancelled = true;
    };
  }, [open, language]);

  if (!open || typeof document === "undefined") return null;

  const sections = visibleSections(locale).filter((section) => section.type !== "cta");
  const title = locale.title || t("customBuild.summary.howToBuild");

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-8" role="presentation">
      <div className="absolute inset-0 bg-charcoal/80" aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wizard-how-to-build-title"
        className="relative z-10 flex max-h-[min(88vh,40rem)] w-full max-w-lg flex-col border border-gold/40 bg-charcoal shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <h2
            id="wizard-how-to-build-title"
            className="font-display text-2xl tracking-wide text-ivory"
          >
            {title}
          </h2>
          <button
            type="button"
            className="shrink-0 border border-gold/70 px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-gold transition-colors hover:bg-gold/10 hover:text-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            onClick={onClose}
          >
            {t("customBuild.summary.closePanel")}
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="space-y-5">
            {sections.map((section) => {
              const paragraphs = splitParagraphs(section.body);
              const heading = section.type === "hero" ? null : section.title;
              return (
                <section key={section.id}>
                  {section.number ? (
                    <p className="text-[11px] uppercase tracking-[0.22em] text-gold">{section.number}</p>
                  ) : null}
                  {heading ? (
                    <h3 className={`${section.number ? "mt-1" : ""} font-display text-lg tracking-wide text-ivory`}>
                      {heading}
                    </h3>
                  ) : null}
                  {paragraphs.length ? (
                    <div className={`${heading || section.number ? "mt-2" : ""} space-y-2 text-sm leading-relaxed text-muted`}>
                      {paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </div>
                  ) : null}
                </section>
              );
            })}
          </div>
        </div>
        <div className="border-t border-white/10 px-5 py-3">
          <Link
            to="/how-to-build"
            className="text-[11px] uppercase tracking-[0.22em] text-gold transition-colors hover:text-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            onClick={onClose}
          >
            {t("customBuild.summary.howToBuildFullPage")}
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}
