import { journalContentHtml } from "../../data/journalContent.js";

export default function JournalHtml({ html, className = "" }) {
  const clean = journalContentHtml(html);
  if (!clean) return null;
  return (
    <div
      className={`journal-html max-w-3xl text-sm leading-relaxed text-muted sm:text-base [&_a]:text-gold [&_blockquote]:border-l [&_blockquote]:border-gold/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h1]:mt-6 [&_h1]:font-display [&_h1]:text-2xl [&_h1]:tracking-wide [&_h1]:text-ivory [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:tracking-wide [&_h2]:text-ivory [&_h3]:mt-5 [&_h3]:font-display [&_h3]:text-lg [&_h3]:text-ivory [&_li]:ml-5 [&_ol>li]:list-decimal [&_p+p]:mt-3 [&_strong]:text-ivory [&_ul>li]:list-disc ${className}`}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
