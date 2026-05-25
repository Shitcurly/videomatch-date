import { API_URL } from "@/lib/utils";

/** Resolve storage URLs from the API so images load on the Next.js origin. */
export function mediaUrl(
  url: string | null | undefined,
  cacheBust?: number | string,
): string | null {
  if (!url) return null;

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

  if (cacheBust === undefined) return resolved;

  const sep = resolved.includes("?") ? "&" : "?";
  return `${resolved}${sep}v=${cacheBust}`;
}
