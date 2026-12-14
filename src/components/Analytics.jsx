import { useEffect } from "react";

export default function Analytics() {
  const measurementId = String(import.meta.env?.VITE_GA_MEASUREMENT_ID ?? "").trim();

  useEffect(() => {
    if (!measurementId || typeof document === "undefined") return undefined;
    if (document.getElementById("pq-ga4")) return undefined;

    const script = document.createElement("script");
    script.id = "pq-ga4";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    window.gtag = gtag;
    gtag("js", new Date());
    gtag("config", measurementId, { anonymize_ip: true });

    return undefined;
  }, [measurementId]);

  return null;
}
