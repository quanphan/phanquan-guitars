import { useEffect } from "react";
import { createPortal } from "react-dom";
import { mediaUrl } from "../../config/api.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";

export default function ServiceImageLightbox({ images, index, onClose, onMove }) {
  const { t } = useLanguage();
  const current = images[index];

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") onMove(-1);
      if (event.key === "ArrowRight") onMove(1);
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, onMove]);

  if (!current || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-charcoal/90 px-6" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0" aria-label={t("services.detail.close")} onClick={onClose} />
      <div className="relative z-10 w-full max-w-5xl">
        <img
          src={mediaUrl(current.path)}
          alt={current.alt || ""}
          className="max-h-[80vh] w-full object-contain"
        />
        {current.caption ? <p className="mt-4 text-sm text-muted">{current.caption}</p> : null}
        <div className="mt-4 flex gap-4">
          {images.length > 1 ? (
            <>
              <button type="button" className="text-[11px] uppercase tracking-[0.18em] text-ivory/80 hover:text-gold" onClick={() => onMove(-1)}>
                {t("services.detail.prevImage")}
              </button>
              <button type="button" className="text-[11px] uppercase tracking-[0.18em] text-ivory/80 hover:text-gold" onClick={() => onMove(1)}>
                {t("services.detail.nextImage")}
              </button>
            </>
          ) : null}
          <button type="button" className="ml-auto text-[11px] uppercase tracking-[0.18em] text-gold" onClick={onClose}>
            {t("services.detail.close")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
