import { Navigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { categoryFallbackKey } from "../data/services.js";
import { getPublicServicePage } from "../services/serviceCatalog.js";
import NotFound from "./NotFound.jsx";
import ServiceCategory from "./ServiceCategory.jsx";
import ServiceDetailPage from "./ServiceDetailPage.jsx";

export default function ServicePage() {
  const { slug } = useParams();
  const [status, setStatus] = useState("loading");
  const [payload, setPayload] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    getPublicServicePage(slug).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        const fallbackKey = categoryFallbackKey(slug);
        if (result.status === 404 && fallbackKey && fallbackKey !== "cnc") {
          setPayload({
            type: "category",
            category: { slug, linkMode: "details", translations: {}, fallbackKey },
            items: [],
            item: null,
          });
          setStatus("ready");
          return;
        }
        setPayload(null);
        setStatus(result.status === 404 ? "missing" : "error");
        return;
      }
      setPayload(result);
      setStatus("ready");
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (status === "missing") {
    if (slug === "3d-design-cnc") return <Navigate to="/contact" replace />;
    return <NotFound />;
  }

  if (status === "ready" && payload?.type === "item" && payload.item) {
    return (
      <ServiceDetailPage
        item={payload.item}
        category={payload.category}
        related={payload.related || payload.items || []}
      />
    );
  }

  return (
    <ServiceCategory
      slug={slug}
      status={status}
      category={payload?.category || null}
      items={payload?.items || []}
    />
  );
}
