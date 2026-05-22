import Link from "next/link";
import { Calendar, Clock } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/marketing/media-image";
import { salonImageUrl } from "@/lib/salon-images";
import type { Salon } from "@/lib/api";

export function SalonCard({ salon }: { salon: Salon }) {
  return (
    <GlassPanel className="overflow-hidden p-0 transition-shadow hover:shadow-[var(--shadow-lift)]">
      <MediaImage
        src={salonImageUrl(salon.slug, salon.image_url)}
        alt={salon.title}
        className="rounded-none rounded-t-2xl"
      />
      <div className="p-6">
        <h3 className="font-display text-lg text-ink">{salon.title}</h3>
        {salon.description && (
          <p className="mt-2 line-clamp-2 text-sm text-ink-muted">{salon.description}</p>
        )}
        <div className="mt-3 flex flex-col gap-1 text-sm text-ink-muted">
          <span className="flex items-center gap-2">
            <Calendar size={14} />
            {salon.schedule_label}
          </span>
          <span className="flex items-center gap-2">
            <Clock size={14} />
            {salon.price_formatted} per seat
          </span>
        </div>
        <Link href={`/salons/${salon.slug}`} className="mt-4 inline-block w-full">
          <Button size="sm" variant="secondary" className="w-full">
            Reserve seat
          </Button>
        </Link>
      </div>
    </GlassPanel>
  );
}
