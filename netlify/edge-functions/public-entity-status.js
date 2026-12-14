const API_ORIGIN = "https://timbowebapi.up.railway.app";

function apiLookup(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";
  const parts = path.split("/").filter(Boolean);
  if (parts.length !== 2) return null;
  const [section, id] = parts;
  if (!id) return null;
  if (section === "guitars" || section === "in-stock") return `/api/products/${encodeURIComponent(id)}`;
  if (section === "services") return `/api/services/${encodeURIComponent(id)}`;
  if (section === "gallery") return `/api/gallery/${encodeURIComponent(id)}`;
  if (section === "series") return `/api/catalog/series`;
  return null;
}

export default async (request, context) => {
  const url = new URL(request.url);
  const apiPath = apiLookup(url.pathname);
  if (!apiPath) return context.next();

  try {
    const response = await fetch(`${API_ORIGIN}${apiPath}`, {
      headers: { accept: "application/json" },
    });
    if (response.status !== 404) {
      if (apiPath === "/api/catalog/series" && response.ok) {
        const body = await response.json();
        const slug = url.pathname.split("/").filter(Boolean)[1];
        const items = Array.isArray(body?.data) ? body.data : [];
        if (!items.some((item) => item?.slug === slug)) {
          return missingPage(url);
        }
      }
      return context.next();
    }
    return missingPage(url);
  } catch {
    return context.next();
  }
};

async function missingPage(url) {
  const page = await fetch(new URL("/404.html", url.origin));
  const html = await page.text();
  return new Response(html, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=60",
    },
  });
}
