const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "div",
  "h1",
  "h2",
  "h3",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "b",
  "i",
  "blockquote",
  "a",
]);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeHref(raw) {
  const href = String(raw || "")
    .trim()
    .replace(/^['"]|['"]$/g, "");
  if (/^(https?:|mailto:)/i.test(href)) return href;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  return "";
}

function hrefFromAttrs(attrs) {
  const match = /\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(String(attrs || ""));
  if (!match) return "";
  return safeHref(match[2] || match[3] || match[4] || "");
}

export function sanitizeEditorHtml(html) {
  const cleaned = String(html || "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/<\/?\s*([a-zA-Z][\w:-]*)\b([^>]*)>/g, (full, tag, attrs) => {
      if (tag.includes(":")) return "";
      const name = tag.toLowerCase();
      const closing = full.startsWith("</");
      if (!ALLOWED_TAGS.has(name)) return "";
      if (name === "br") return closing ? "" : "<br />";
      if (closing) return `</${name}>`;
      if (name === "a") {
        const href = hrefFromAttrs(attrs);
        return href ? `<a href="${escapeHtml(href)}" rel="noopener noreferrer" target="_blank">` : "<a>";
      }
      return `<${name}>`;
    })
    .replace(/<(p|div|h[1-3]|li|blockquote)>(?:\s|&nbsp;|<br \/>)*<\/\1>/gi, "")
    .replace(/(?:<br \/>\s*){3,}/gi, "<br /><br />")
    .trim();
  return cleaned === "<br />" ? "" : cleaned;
}

export function plainTextToEditorHtml(value) {
  const blocks = String(value || "")
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
  return blocks
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br />")}</p>`)
    .join("");
}
