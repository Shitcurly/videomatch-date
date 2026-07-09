import Link from "next/link";
import { Calendar, Clock } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/marketing/media-image";
import { salonImageUrl } from "@/lib/salon-images";
import { cn } from "@/lib/utils";
import type { Salon } from "@/lib/api";

export function SalonCard({
  salon,
  elevated = false,
}: {
  salon: Salon;
  elevated?: boolean;
}) {
  return (
    <GlassPanel
      className={cn(
        "flex h-full flex-col overflow-hidden p-0 transition-all duration-500 ease-[var(--ease-premium)]",
        "hover:shadow-[var(--shadow-lift)]",
        elevated && "hover:-translate-y-1 motion-reduce:hover:translate-y-0",
      )}
    >
      <MediaImage
        src={salonImageUrl(salon.slug, salon.image_url)}
        alt={salon.title}
        className="shrink-0 rounded-none rounded-t-2xl"
      />
      <div className="flex min-h-[15.5rem] flex-1 flex-col p-6">
        <h3 className="line-clamp-2 min-h-[3.25rem] font-display text-lg leading-snug text-ink">
          {salon.title}
        </h3>
        <p className="mt-2 line-clamp-2 min-h-[2.75rem] text-sm leading-snug text-ink-muted">
          {salon.description || "\u00A0"}
        </p>
        <div className="mt-3 flex min-h-[3rem] flex-col justify-center gap-1 text-sm text-ink-muted">
          <span className="flex items-center gap-2">
            <Calendar size={14} className="shrink-0" />
            <span className="line-clamp-1">{salon.schedule_label}</span>
          </span>
          <span className="flex items-center gap-2">
            <Clock size={14} className="shrink-0" />
            <span className="line-clamp-1">{salon.price_formatted} per seat</span>
          </span>
        </div>
        <Link href={`/salons/${salon.slug}`} className="mt-auto shrink-0 pt-4">
          <Button size="sm" variant="secondary" className="w-full">
            Reserve seat
          </Button>
        </Link>
      </div>
    </GlassPanel>
  );
}
