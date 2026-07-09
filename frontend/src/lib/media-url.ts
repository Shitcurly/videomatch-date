import { API_URL } from "@/lib/utils";

function withCacheBust(url: string, cacheBust?: number | string): string {
  if (cacheBust === undefined) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}v=${cacheBust}`;
}

/** Same-origin path for Laravel public disk files (proxied in next.config). */
function storageProxyPath(url: string): string | null {
  if (url.startsWith("/storage/")) return url;

  try {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith("/storage/")) {
      return `${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // fall through
  }

  return null;
}

/** Resolve storage URLs from the API so images load on the Next.js origin. */
export function mediaUrl(
  url: string | null | undefined,
  cacheBust?: number | string,
): string | null {
  if (!url) return null;

  const proxied = storageProxyPath(url);
  if (proxied) return withCacheBust(proxied, cacheBust);

  let resolved = url;

  if (url.startsWith("/")) {
    resolved = `${API_URL.replace(/\/$/, "")}${url}`;
  } else {
    try {
      const parsed = new URL(url);
      const api = new URL(API_URL);
      const needsRewrite =
        (parsed.hostname === "localhost" && parsed.port === "") ||
        parsed.origin !== api.origin;

      if (needsRewrite && parsed.pathname.startsWith("/storage")) {
        resolved = `${api.origin}${parsed.pathname}${parsed.search}`;
      }
    } catch {
      resolved = url;
    }
  }

  return withCacheBust(resolved, cacheBust);
}
