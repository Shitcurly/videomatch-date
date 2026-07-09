import { mediaUrl } from "@/lib/media-url";

/** Fallback marketing images until API image_url is set */
export const SALON_IMAGE_FALLBACKS: Record<string, string> = {
  "christian-fellowship": "/media/salon-christian.jpg",
  "jewish-mixer": "/media/salon-jewish.jpg",
  "young-professionals": "/media/salon-professionals.jpg",
  "latin-singles": "/media/salon-latin.jpg",
};

export function salonImageUrl(slug: string, apiUrl?: string | null): string {
  if (apiUrl) {
    return mediaUrl(apiUrl) ?? apiUrl;
  }
  return SALON_IMAGE_FALLBACKS[slug] ?? "/media/placeholder.svg";
}
