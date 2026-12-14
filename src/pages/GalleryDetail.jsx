import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import BackLink from "../components/BackLink.jsx";
import Button from "../components/Button.jsx";
import PageHeader from "../components/PageHeader.jsx";
import GalleryMediaPlayer from "../components/gallery/GalleryMediaPlayer.jsx";
import JournalHtml from "../components/gallery/JournalHtml.jsx";
import { galleryPostCopy, journalRelatedLinks, orderedGalleryMedia } from "../data/gallery.js";
import { journalContentPlain } from "../data/journalContent.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { getPublicGalleryPost } from "../services/galleryService.js";
import { mediaUrl } from "../config/api.js";
import Seo from "../components/Seo.jsx";
import { articleJsonLd } from "../seo/jsonLd.js";
import { absoluteUrl, publicSiteUrl } from "../seo/site.js";

export default function GalleryDetail() {
  const { id } = useParams();
  const { t, language } = useLanguage();
  const [post, setPost] = useState(null);
  const [status, setStatus] = useState("loading");
  const [reloadToken, setReloadToken] = useState(0);
  const retry = useCallback(() => setReloadToken((current) => current + 1), []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setStatus("loading");
      setPost(null);
      const result = await getPublicGalleryPost(id);
      if (cancelled) return;
      if (!result.ok) {
        setStatus(result.code === "NOT_FOUND" ? "notFound" : "error");
        return;
      }
      setPost(result.post);
      setStatus("ready");
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id, reloadToken]);

  if (status === "loading") {
    return (
      <section className="page-start page-end mx-auto max-w-5xl px-6 lg:px-10">
        <p className="text-sm text-muted">{t("gallery.loading")}</p>
      </section>
    );
  }

  if (status === "error") {
    return (
      <section className="page-start page-end mx-auto max-w-5xl px-6 lg:px-10">
        <p className="text-sm text-muted">{t("gallery.unavailable")}</p>
        <Button type="button" variant="outline" className="mt-6" onClick={retry}>
          {t("home.artOfMaking.retry")}
        </Button>
      </section>
    );
  }

  if (status === "notFound" || !post) {
    return (
      <section className="page-start page-end mx-auto max-w-5xl px-6 lg:px-10">
        <Seo title={t("seo.notFound.title")} description={t("gallery.errors.NOT_FOUND")} noindex />
        <p className="text-sm text-muted">{t("gallery.errors.NOT_FOUND")}</p>
        <Link to="/gallery" className="mt-6 inline-block text-[11px] uppercase tracking-[0.22em] text-gold">
          {t("gallery.title")}
        </Link>
      </section>
    );
  }

  const media = orderedGalleryMedia(post);
  const copy = galleryPostCopy(post, language);
  const related = journalRelatedLinks(post);
  const coverImage = media.find((item) => item.kind === "image");
  const coverUrl = coverImage?.path ? mediaUrl(coverImage.path) : undefined;
  const published = post.publishedAt ? new Date(post.publishedAt) : null;
  const publishedLabel =
    published && !Number.isNaN(published.getTime())
      ? new Intl.DateTimeFormat(language === "vi" ? "vi-VN" : "en-GB", { dateStyle: "long" }).format(published)
      : "";

  return (
    <section className="page-end">
      <Seo
        title={copy.title}
        description={copy.excerpt || journalContentPlain(copy.content) || t("seo.galleryDetail.description")}
        image={coverUrl}
        breadcrumbs={[
          { name: t("nav.home"), path: "/" },
          { name: t("nav.gallery"), path: "/gallery" },
          { name: copy.title, path: `/gallery/${id}` },
        ]}
        jsonLd={articleJsonLd({
          headline: copy.title,
          description: copy.excerpt || journalContentPlain(copy.content),
          url: absoluteUrl(`/gallery/${id}`, publicSiteUrl()),
          image: coverUrl,
          datePublished: post.publishedAt || undefined,
          dateModified: post.updatedAt || undefined,
        })}
      />
      <PageHeader eyebrow={t("gallery.eyebrow")} title={copy.title} description={copy.excerpt || undefined}>
        <div className="mt-8">
          <BackLink to="/gallery" label={t("gallery.title")} />
        </div>
      </PageHeader>
      <div className="page-follow mx-auto max-w-5xl px-6 lg:px-10">
        {publishedLabel ? (
          <p className="text-[11px] uppercase tracking-[0.18em] text-gold">
            {t("gallery.published")} {publishedLabel}
          </p>
        ) : null}
        {media[0] ? <GalleryMediaPlayer item={media[0]} title={copy.title} /> : null}
        {copy.content ? <JournalHtml html={copy.content} className="mt-8" /> : null}
        {media.length > 1 ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {media.slice(1).map((item, index) => (
              <GalleryMediaPlayer key={item.id} item={item} title={`${copy.title} (${index + 2})`} />
            ))}
          </div>
        ) : null}
        <nav className="mt-12 border-t border-white/10 pt-8" aria-label={t("gallery.related")}>
          <p className="text-[11px] uppercase tracking-[0.22em] text-gold">{t("gallery.related")}</p>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            {related.map((item) => (
              <li key={item.path}>
                <Link to={item.path} className="text-sm text-ivory/80 transition-colors hover:text-gold">
                  {t(`gallery.relatedLinks.${item.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
