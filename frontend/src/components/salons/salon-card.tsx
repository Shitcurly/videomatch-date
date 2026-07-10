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
        "flex flex-col overflow-hidden p-0 transition-all duration-500 ease-[var(--ease-premium)]",
        "md:h-full",
        "hover:shadow-[var(--shadow-lift)]",
        elevated && "hover:-translate-y-1 motion-reduce:hover:translate-y-0",
      )}
    >
      <MediaImage
        src={salonImageUrl(salon.slug, salon.image_url)}
        alt={salon.title}
        aspect="aspect-[16/10] md:aspect-[4/3]"
        className="shrink-0 rounded-none rounded-t-2xl"
      />
      <div className="flex flex-col p-4 md:min-h-[15.5rem] md:flex-1 md:p-6">
        <h3 className="line-clamp-2 font-display text-lg leading-snug text-ink md:min-h-[3.25rem]">
          {salon.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-snug text-ink-muted md:min-h-[2.75rem]">
          {salon.description || "\u00A0"}
        </p>
        <div className="mt-3 flex flex-col gap-1 text-sm text-ink-muted md:min-h-[3rem] md:justify-center">
          <span className="flex items-center gap-2">
            <Calendar size={14} className="shrink-0" />
            <span className="line-clamp-1">{salon.schedule_label}</span>
          </span>
          <span className="flex items-center gap-2">
            <Clock size={14} className="shrink-0" />
            <span className="line-clamp-1">{salon.price_formatted} per seat</span>
          </span>
        </div>
        <Link href={`/salons/${salon.slug}`} className="mt-4 shrink-0 md:mt-auto md:pt-4">
          <Button size="sm" variant="secondary" className="w-full">
            Reserve seat
          </Button>
        </Link>
      </div>
    </GlassPanel>
  );
}
