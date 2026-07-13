import DOMPurify from "isomorphic-dompurify";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "code",
  "pre",
  "ul",
  "ol",
  "li",
  "blockquote",
  "a",
];

const ALLOWED_ATTR = ["href", "target", "rel", "class"];

/** Client-side XSS sanitization before send and before render. */
export function sanitizeChatHtml(dirty: string): string {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
  });
}

export function htmlToPlainText(html: string): string {
  if (typeof document === "undefined") {
    return html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim();
  }
  const el = document.createElement("div");
  el.innerHTML = sanitizeChatHtml(html);
  return (el.textContent ?? "").trim();
}

export function isEffectivelyEmptyHtml(html: string): boolean {
  return htmlToPlainText(html).length === 0;
}

/** True when HTML has formatting beyond a single plain paragraph. */
export function htmlHasFormatting(html: string): boolean {
  const cleaned = sanitizeChatHtml(html);
  if (/<(strong|b|em|i|u|s|strike|code|pre|ul|ol|li|blockquote|a)\b/i.test(cleaned)) {
    return true;
  }
  const paragraphs = cleaned.match(/<p\b/gi);
  return (paragraphs?.length ?? 0) > 1;
}
