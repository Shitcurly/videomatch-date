import Link from "next/link";
import { Calendar, Ticket } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/marketing/media-image";
import { themedEventImageUrl } from "@/lib/themed-event-images";
import { cn } from "@/lib/utils";
import type { ThemedEvent } from "@/lib/api";

const FALLBACK_DESCRIPTION =
  "Join a curated virtual room with limited seats and real conversation.";

export function ThemedEventCard({
  themedEvent,
  elevated = false,
}: {
  themedEvent: ThemedEvent;
  elevated?: boolean;
}) {
  const description = themedEvent.description?.trim() || FALLBACK_DESCRIPTION;

  return (
    <GlassPanel
      className={cn(
        "flex h-full flex-col overflow-hidden p-0 transition-all duration-500 ease-[var(--ease-premium)]",
        "hover:shadow-[var(--shadow-lift)]",
        elevated && "hover:-translate-y-1 motion-reduce:hover:translate-y-0",
      )}
    >
      <MediaImage
        src={themedEventImageUrl(themedEvent.slug, themedEvent.image_url)}
        alt={themedEvent.title}
        aspect="aspect-[16/9]"
        className="shrink-0 rounded-none rounded-t-2xl"
      />

      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="space-y-1.5">
          <h3 className="line-clamp-2 min-h-[2.5rem] font-display text-lg leading-snug text-ink">
            {themedEvent.title}
          </h3>
          <p className="line-clamp-2 min-h-[2.625rem] text-sm leading-relaxed text-ink-muted">
            {description}
          </p>
        </div>

        <div className="mt-auto space-y-1 text-sm text-ink-muted">
          <p className="flex items-center gap-2">
            <Calendar size={14} className="shrink-0 text-accent" aria-hidden />
            <span className="line-clamp-1">{themedEvent.schedule_label}</span>
          </p>
          {(themedEvent.city || themedEvent.state || themedEvent.postal_code) && (
            <p className="line-clamp-1 text-xs">
              {[themedEvent.city, themedEvent.state, themedEvent.postal_code]
                .filter(Boolean)
                .join(", ")}
              {themedEvent.timezone ? ` · ${themedEvent.timezone.replace(/_/g, " ")}` : ""}
            </p>
          )}
          <p className="flex items-center gap-2">
            <Ticket size={14} className="shrink-0 text-accent" aria-hidden />
            <span className="line-clamp-1">
              {themedEvent.price_formatted} per seat
            </span>
          </p>
        </div>

        <Link
          href={`/themed-events/${themedEvent.slug}`}
          className="block pt-1"
        >
          <Button size="sm" variant="secondary" className="w-full">
            Reserve seat
          </Button>
        </Link>
      </div>
    </GlassPanel>
  );
}
