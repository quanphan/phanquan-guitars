import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import Seo from "../components/Seo.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

export default function NotFound() {
  const { t } = useLanguage();
  return (
    <>
      <Seo title={t("seo.notFound.title")} description={t("seo.notFound.description")} noindex />
      <PageHeader title={t("seo.notFound.title")} description={t("seo.notFound.description")} />
      <div className="page-end mx-auto max-w-7xl px-6 lg:px-10">
        <Link to="/" className="text-[11px] uppercase tracking-[0.22em] text-gold hover:text-gold-light">
          {t("pages.backHome")}
        </Link>
      </div>
    </>
  );
}
