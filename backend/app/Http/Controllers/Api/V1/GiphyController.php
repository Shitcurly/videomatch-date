<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\GifCatalog;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GiphyController extends Controller
{
    public function trending(Request $request): JsonResponse
    {
        $data = $request->validate([
            'offset' => ['nullable', 'integer', 'min:0'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $offset = (int) ($data['offset'] ?? 0);
        $limit = (int) ($data['limit'] ?? 24);

        return $this->proxyOrCatalog(
            'https://api.giphy.com/v1/gifs/trending',
            [
                'offset' => $offset,
                'limit' => $limit,
                'rating' => 'pg-13',
            ],
            null,
            $offset,
            $limit,
        );
    }

    public function search(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q' => ['required', 'string', 'min:1', 'max:100'],
            'offset' => ['nullable', 'integer', 'min:0'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $offset = (int) ($data['offset'] ?? 0);
        $limit = (int) ($data['limit'] ?? 24);

        return $this->proxyOrCatalog(
            'https://api.giphy.com/v1/gifs/search',
            [
                'q' => $data['q'],
                'offset' => $offset,
                'limit' => $limit,
                'rating' => 'pg-13',
                'lang' => 'en',
            ],
            $data['q'],
            $offset,
            $limit,
        );
    }

    /**
     * @param  array<string, mixed>  $query
     */
    private function proxyOrCatalog(
        string $url,
        array $query,
        ?string $search,
        int $offset,
        int $limit,
    ): JsonResponse {
        $apiKey = config('services.giphy.key');
        if (! is_string($apiKey) || $apiKey === '') {
            $page = GifCatalog::page($search, $offset, $limit);

            return response()->json([
                'data' => $page['data'],
                'meta' => array_merge($page['meta'], ['source' => 'catalog']),
            ]);
        }

        try {
            $response = Http::timeout(8)
                ->get($url, array_merge($query, ['api_key' => $apiKey]))
                ->throw();
        } catch (RequestException $e) {
            Log::warning('Giphy proxy failed; using catalog fallback', [
                'status' => $e->response?->status(),
            ]);

            $page = GifCatalog::page($search, $offset, $limit);

            return response()->json([
                'data' => $page['data'],
                'meta' => array_merge($page['meta'], ['source' => 'catalog']),
                'message' => $e->response?->status() === 429
                    ? 'Giphy rate limit — showing offline GIFs.'
                    : null,
            ]);
        } catch (\Throwable $e) {
            Log::warning('Giphy proxy error; using catalog fallback', [
                'error' => $e->getMessage(),
            ]);
            $page = GifCatalog::page($search, $offset, $limit);

            return response()->json([
                'data' => $page['data'],
                'meta' => array_merge($page['meta'], ['source' => 'catalog']),
            ]);
        }

        $json = $response->json();
        $items = collect($json['data'] ?? [])->map(function (array $gif) {
            $images = $gif['images'] ?? [];
            $preview = $images['fixed_width']
                ?? $images['fixed_height']
                ?? $images['fixed_width_small']
                ?? $images['preview_gif']
                ?? $images['downsized_small']
                ?? null;
            $full = $images['downsized_medium']
                ?? $images['downsized']
                ?? $images['original']
                ?? null;

            $previewUrl = is_array($preview) ? ($preview['url'] ?? null) : null;
            $fullUrl = is_array($full) ? ($full['url'] ?? null) : null;

            return [
                'id' => (string) ($gif['id'] ?? ''),
                'title' => (string) ($gif['title'] ?? 'GIF'),
                'preview_url' => $previewUrl,
                'url' => $fullUrl ?? $previewUrl,
                'width' => (int) ($full['width'] ?? $preview['width'] ?? 0),
                'height' => (int) ($full['height'] ?? $preview['height'] ?? 0),
            ];
        })->filter(fn ($g) => $g['id'] !== '' && $g['url'] && $g['preview_url'])->values();

        if ($items->isEmpty()) {
            $page = GifCatalog::page($search, $offset, $limit);

            return response()->json([
                'data' => $page['data'],
                'meta' => array_merge($page['meta'], ['source' => 'catalog']),
            ]);
        }

        return response()->json([
            'data' => $items,
            'meta' => [
                'offset' => (int) ($json['pagination']['offset'] ?? 0),
                'total_count' => (int) ($json['pagination']['total_count'] ?? 0),
                'count' => (int) ($json['pagination']['count'] ?? $items->count()),
                'source' => 'giphy',
            ],
        ]);
    }
}
