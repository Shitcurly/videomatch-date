import Link from "next/link";
import { Calendar, Clock } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/marketing/media-image";
import { themedEventImageUrl } from "@/lib/themed-event-images";
import { cn } from "@/lib/utils";
import type { ThemedEvent } from "@/lib/api";

export function ThemedEventCard({
  themedEvent,
  elevated = false,
}: {
  themedEvent: ThemedEvent;
  elevated?: boolean;
}) {
  return (
    <GlassPanel
      className={cn(
        "flex flex-col overflow-hidden p-0 transition-all duration-500 ease-[var(--ease-premium)]",
        "md:h-full",
        "hover:shadow-[var(--shadow-lift)]",
        elevated && "hover:-translate-y-1 motion-reduce:hover:translate-y-0",
      )}
    >
      <MediaImage
        src={themedEventImageUrl(themedEvent.slug, themedEvent.image_url)}
        alt={themedEvent.title}
        aspect="aspect-[16/10] md:aspect-[4/3]"
        className="shrink-0 rounded-none rounded-t-2xl"
      />
      <div className="flex flex-col p-4 md:min-h-[15.5rem] md:flex-1 md:p-6">
        <h3 className="line-clamp-2 font-display text-lg leading-snug text-ink md:min-h-[3.25rem]">
          {themedEvent.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-snug text-ink-muted md:min-h-[2.75rem]">
          {themedEvent.description || "\u00A0"}
        </p>
        <div className="mt-3 flex flex-col gap-1 text-sm text-ink-muted md:min-h-[3rem] md:justify-center">
          <span className="flex items-center gap-2">
            <Calendar size={14} className="shrink-0" />
            <span className="line-clamp-1">{themedEvent.schedule_label}</span>
          </span>
          <span className="flex items-center gap-2">
            <Clock size={14} className="shrink-0" />
            <span className="line-clamp-1">{themedEvent.price_formatted} per seat</span>
          </span>
        </div>
        <Link href={`/themed-events/${themedEvent.slug}`} className="mt-4 shrink-0 md:mt-auto md:pt-4">
          <Button size="sm" variant="secondary" className="w-full">
            Reserve seat
          </Button>
        </Link>
      </div>
    </GlassPanel>
  );
}
