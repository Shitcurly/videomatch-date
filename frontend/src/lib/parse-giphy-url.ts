import type { GifContent } from "@/lib/chat-content";

const GIPHY_PAGE =
  /^(?:https?:\/\/)?(?:www\.)?giphy\.com\/(?:gifs|embed|clips)\/([a-zA-Z0-9_-]+)(?:[/?#].*)?$/i;
const GIPHY_MEDIA =
  /^(?:https?:\/\/)?(?:media\d*\.|i\.)?giphy\.com\/(?:media\/)?([a-zA-Z0-9]+)(?:\/|\.gif|\.webp|\/giphy\.gif|\/giphy\.webp|\/200\.gif|\/200w\.gif).*$/i;
const GIPHY_SHORT =
  /^(?:https?:\/\/)?(?:www\.)?gph\.is\/([a-zA-Z0-9]+)(?:[/?#].*)?$/i;

/** Giphy gif IDs are alphanumeric; page slugs end with `-{id}`. */
function extractIdFromSlug(slug: string): string | null {
  const trimmed = slug.trim();
  if (!trimmed) return null;
  // Pure id (embed / media)
  if (/^[a-zA-Z0-9]+$/.test(trimmed) && trimmed.length >= 4) {
    return trimmed;
  }
  // slug-with-words-{id}
  const parts = trimmed.split("-");
  const last = parts[parts.length - 1];
  if (last && /^[a-zA-Z0-9]+$/.test(last) && last.length >= 4) {
    return last;
  }
  return null;
}

/**
 * Parse a Giphy share / media URL into a GIF id.
 * Supports giphy.com/gifs/…, embed, media CDN, and gph.is short links (id only).
 */
export function extractGiphyId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;

  let url = raw;
  try {
    // Normalize missing protocol for URL parsing edge cases
    if (!/^https?:\/\//i.test(url) && /giphy\.com|gph\.is/i.test(url)) {
      url = `https://${url}`;
    }
  } catch {
    /* keep raw */
  }

  const page = url.match(GIPHY_PAGE);
  if (page?.[1]) return extractIdFromSlug(page[1]);

  const media = url.match(GIPHY_MEDIA);
  if (media?.[1]) return media[1];

  const short = url.match(GIPHY_SHORT);
  if (short?.[1]) return short[1];

  // Fallback: find /gifs/{slug} or /media/{id} anywhere in the string
  const embedded =
    raw.match(/giphy\.com\/(?:gifs|embed)\/([a-zA-Z0-9_-]+)/i) ??
    raw.match(/giphy\.com\/media\/([a-zA-Z0-9]+)/i);
  if (embedded?.[1]) return extractIdFromSlug(embedded[1]);

  return null;
}

/** True when the message is (essentially) only a Giphy URL. */
export function isSoloGiphyUrl(text: string): boolean {
  const plain = text
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .trim();
  if (!plain) return false;
  // Allow optional surrounding whitespace / a single URL
  const oneLine = plain.replace(/\s+/g, " ").trim();
  return extractGiphyId(oneLine) !== null && !/\s/.test(oneLine);
}

export function giphyContentFromId(
  id: string,
  title = "GIF",
): GifContent {
  const url = `https://media.giphy.com/media/${id}/giphy.gif`;
  const preview_url = `https://media.giphy.com/media/${id}/200.gif`;
  return {
    id,
    title,
    url,
    preview_url,
    width: 0,
    height: 0,
    provider: "giphy",
  };
}

/** Build GifContent from a pasted Giphy URL, or null if not recognized. */
export function gifFromGiphyUrl(text: string): GifContent | null {
  const plain = text
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const id = extractGiphyId(plain);
  if (!id) return null;
  return giphyContentFromId(id);
}
