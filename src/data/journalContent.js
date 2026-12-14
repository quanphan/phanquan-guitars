const HTML_TAG = /<(p|br|div|h[1-6]|ul|ol|li|strong|em|b|i|blockquote|span|a)(\s|\/|>)/i;
const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "div",
  "h1",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "b",
  "i",
  "blockquote",
  "span",
  "a",
  "hr",
]);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function looksLikeHtml(value) {
  return HTML_TAG.test(String(value || ""));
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

export function sanitizeJournalHtml(html) {
  return String(html || "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/on\w+\s*=\s*("[\s\S]*?"|'[\s\S]*?'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "")
    .replace(/<\/?([a-z][a-z0-9]*)\b([^>]*)>/gi, (full, tag, attrs) => {
      const name = tag.toLowerCase();
      const closing = full.startsWith("</");
      if (!ALLOWED_TAGS.has(name)) return "";
      if (name === "br" || name === "hr") return closing ? "" : `<${name} />`;
      if (closing) return `</${name}>`;
      if (name === "a") {
        const href = hrefFromAttrs(attrs);
        return href ? `<a href="${escapeHtml(href)}" rel="noopener noreferrer" target="_blank">` : "<a>";
      }
      return `<${name}>`;
    })
    .trim();
}

function formatInline(escaped) {
  return escaped.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

export function journalMarkdownToHtml(value) {
  const lines = String(value || "")
    .replace(/\r\n/g, "\n")
    .split("\n");
  const blocks = [];
  let paragraph = [];
  let list = null;

  function flushParagraph() {
    if (!paragraph.length) return;
    blocks.push(`<p>${paragraph.map((line) => formatInline(line)).join("<br />")}</p>`);
    paragraph = [];
  }

  function flushList() {
    if (!list) return;
    blocks.push(`<${list.tag}>${list.items.map((item) => `<li>${formatInline(item)}</li>`).join("")}</${list.tag}>`);
    list = null;
  }

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    const unordered = /^[-*]\s+(.+)$/.exec(trimmed);
    const ordered = /^\d+\.\s+(.+)$/.exec(trimmed);
    if (heading) {
      flushParagraph();
      flushList();
      const level = heading[1].length;
      blocks.push(`<h${level}>${formatInline(escapeHtml(heading[2]))}</h${level}>`);
      continue;
    }
    if (unordered) {
      flushParagraph();
      if (!list || list.tag !== "ul") {
        flushList();
        list = { tag: "ul", items: [] };
      }
      list.items.push(escapeHtml(unordered[1]));
      continue;
    }
    if (ordered) {
      flushParagraph();
      if (!list || list.tag !== "ol") {
        flushList();
        list = { tag: "ol", items: [] };
      }
      list.items.push(escapeHtml(ordered[1]));
      continue;
    }
    flushList();
    paragraph.push(escapeHtml(line.trimEnd()));
  }
  flushParagraph();
  flushList();
  return blocks.join("");
}

export function journalContentHtml(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  return looksLikeHtml(raw) ? sanitizeJournalHtml(raw) : journalMarkdownToHtml(raw);
}

export function journalContentPlain(value) {
  return journalContentHtml(value)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6])>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}
