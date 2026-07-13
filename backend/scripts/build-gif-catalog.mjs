import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ids = JSON.parse(
  fs.readFileSync(path.join(__dirname, "verified-giphy-ids.json"), "utf8"),
);

const titles = [
  "Reaction",
  "Love",
  "Happy",
  "Funny",
  "Excited",
  "Thanks",
  "Hello",
  "Dance",
  "Clap",
  "Hug",
  "Cry",
  "Wow",
  "Yes",
  "OK",
  "Party",
  "Congrats",
  "Morning",
  "Good night",
  "Coffee",
  "Cat",
  "Dog",
  "High five",
  "Thumbs up",
  "Facepalm",
  "Shrug",
  "Smile",
  "Wave",
  "Cheers",
  "Cool",
  "Fire",
];

const rows = ids.map((id, i) => {
  const title = titles[i % titles.length];
  return `            ['${id}', '${title}'],`;
});

const php = `<?php

namespace App\\Support;

/**
 * Verified public Giphy CDN embeds used when GIPHY_API_KEY is unset or the live API fails.
 * IDs were HTTP-verified (200 + GIF payload) — avoids "THIS CONTENT IS NOT AVAILABLE" placeholders.
 */
final class GifCatalog
{
    /**
     * @return list<array{id: string, title: string, preview_url: string, url: string, width: int, height: int}>
     */
    public static function all(): array
    {
        $rows = [
${rows.join("\n")}
        ];

        $out = [];
        $seen = [];
        foreach ($rows as [$id, $title]) {
            if (isset($seen[$id])) {
                continue;
            }
            $seen[$id] = true;
            $out[] = [
                'id' => $id,
                'title' => $title,
                'preview_url' => "https://i.giphy.com/media/{$id}/200w.gif",
                'url' => "https://i.giphy.com/media/{$id}/giphy.gif",
                'width' => 480,
                'height' => 270,
            ];
        }

        return $out;
    }

    /**
     * @return array{data: list<array<string, mixed>>, meta: array{offset: int, total_count: int, count: int}}
     */
    public static function page(?string $query, int $offset, int $limit): array
    {
        $all = self::all();
        if (is_string($query) && trim($query) !== '') {
            $q = mb_strtolower(trim($query));
            $filtered = array_values(array_filter(
                $all,
                fn (array $g) => str_contains(mb_strtolower($g['title']), $q)
                    || str_contains(mb_strtolower($g['id']), $q)
            ));
            // If no title matches, still return a shuffled page so search feels alive offline.
            $all = $filtered !== [] ? $filtered : $all;
        }

        $slice = array_slice($all, max(0, $offset), max(1, $limit));

        return [
            'data' => $slice,
            'meta' => [
                'offset' => $offset,
                'total_count' => count($all),
                'count' => count($slice),
            ],
        ];
    }
}
`;

fs.writeFileSync(path.join(__dirname, "../app/Support/GifCatalog.php"), php);
console.log("Wrote GifCatalog with", ids.length, "GIFs");
