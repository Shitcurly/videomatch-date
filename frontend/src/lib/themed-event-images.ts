import { mediaUrl } from "@/lib/media-url";

/** Fallback marketing images until API image_url is set */
export const THEMED_EVENT_IMAGE_FALLBACKS: Record<string, string> = {
  "christian-fellowship": "/media/themed-event-christian.jpg",
  "jewish-mixer": "/media/themed-event-jewish.jpg",
  "young-professionals": "/media/themed-event-professionals.jpg",
  "latin-singles": "/media/themed-event-latin.jpg",
};

export function themedEventImageUrl(slug: string, apiUrl?: string | null): string {
  if (apiUrl) {
    return mediaUrl(apiUrl) ?? apiUrl;
  }
  return THEMED_EVENT_IMAGE_FALLBACKS[slug] ?? "/media/placeholder.svg";
}
