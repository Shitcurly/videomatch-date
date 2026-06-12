import data from "@emoji-mart/data";

type EmojiRecord = {
  id: string;
  name: string;
  keywords?: string[];
  skins: { native: string }[];
};

type EmojiMartData = {
  emojis: Record<string, EmojiRecord>;
};

export type EmojiSuggestion = {
  native: string;
  shortcode: string;
  name: string;
};

let index: EmojiSuggestion[] | null = null;

function buildIndex(): EmojiSuggestion[] {
  if (index) return index;

  const emojis = Object.values((data as EmojiMartData).emojis);
  const seen = new Set<string>();
  const rows: EmojiSuggestion[] = [];

  for (const emoji of emojis) {
    const native = emoji.skins[0]?.native;
    if (!native || seen.has(native)) continue;
    seen.add(native);

    rows.push({
      native,
      shortcode: emoji.id,
      name: emoji.name,
    });
  }

  index = rows;
  return rows;
}

export function searchEmojiShortcodes(query: string, limit = 8): EmojiSuggestion[] {
  const q = query
    .toLowerCase()
    .replace(/^:/, "")
    .replace(/:$/, "")
    .trim();

  if (q.length < 2) return [];

  const results: EmojiSuggestion[] = [];
  const emojis = Object.values((data as EmojiMartData).emojis);

  for (const emoji of emojis) {
    const native = emoji.skins[0]?.native;
    if (!native) continue;

    const idMatch = emoji.id.includes(q);
    const nameMatch = emoji.name.toLowerCase().includes(q);
    const keywordMatch = emoji.keywords?.some((k) => k.toLowerCase().includes(q));

    if (idMatch || nameMatch || keywordMatch) {
      results.push({
        native,
        shortcode: emoji.id,
        name: emoji.name,
      });
      if (results.length >= limit) break;
    }
  }

  return results;
}

export function resolveShortcode(token: string): string | null {
  const q = token.replace(/^:/, "").replace(/:$/, "").toLowerCase();
  if (!q) return null;

  const emojis = (data as EmojiMartData).emojis;
  const exact = emojis[q];
  if (exact?.skins[0]?.native) return exact.skins[0].native;

  const match = buildIndex().find((e) => e.shortcode === q);
  return match?.native ?? null;
}
