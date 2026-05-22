"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Users } from "lucide-react";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/marketing/media-image";
import { api, ApiError, type Salon, type SalonOccurrence } from "@/lib/api";
import { salonImageUrl } from "@/lib/salon-images";
import { isAuthenticated } from "@/lib/auth";
import { cn } from "@/lib/utils";

export default function SalonDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [occurrences, setOccurrences] = useState<SalonOccurrence[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);

  useEffect(() => {
    if (!slug) return;
    api
      .getSalon(slug)
      .then((r) => {
        setSalon(r.data.salon);
        setOccurrences(r.data.occurrences);
        const first = r.data.occurrences.find((o) => o.is_bookable);
        if (first) setSelectedId(first.id);
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  async function handleReserve() {
    if (!selectedId) return;
    if (!isAuthenticated()) {
      router.push(`/login?redirect=/salons/${slug}`);
      return;
    }
    setCheckingOut(true);
    setError(null);
    try {
      const res = await api.checkout(selectedId);
      if (res.checkout_url) {
        window.location.href = res.checkout_url;
      } else {
        router.push("/bookings?confirmed=1");
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Checkout failed");
    } finally {
      setCheckingOut(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <p className="text-ink-muted">Loading…</p>
      </div>
    );
  }

  if (!salon) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas gap-4">
        <p className="text-ink-muted">Salon not found</p>
        <Link href="/salons">
          <Button variant="secondary">Back to salons</Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="pt-28 pb-24">
        <div className="mx-auto max-w-4xl px-6">
          <Link
            href="/salons"
            className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink"
          >
            <ArrowLeft size={16} />
            All salons
          </Link>

          <GlassPanel className="mt-8 overflow-hidden p-0">
            <MediaImage
              src={salonImageUrl(salon.slug, salon.image_url)}
              alt={salon.title}
              aspect="aspect-[21/9]"
              className="rounded-none"
            />
            <div className="p-8">
              <h1 className="font-display text-3xl text-ink">{salon.title}</h1>
              <p className="mt-4 text-ink-muted leading-relaxed">
                {salon.description}
              </p>
              <div className="mt-6 flex flex-wrap gap-4 text-sm text-ink-muted">
                <span className="flex items-center gap-2">
                  <Calendar size={16} />
                  {salon.schedule_label}
                </span>
                <span className="flex items-center gap-2">
                  <Users size={16} />
                  Up to {salon.capacity} guests
                </span>
              </div>
            </div>
          </GlassPanel>

          {error && (
            <p className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <GlassPanel className="mt-8 p-8">
            <h2 className="font-display text-xl text-ink">Choose a date</h2>
            <p className="mt-2 text-sm text-ink-muted">
              {salon.price_formatted} per seat · secure checkout
            </p>

            <ul className="mt-6 space-y-3">
              {occurrences.length === 0 && (
                <li className="text-sm text-ink-muted">No upcoming dates — check back soon.</li>
              )}
              {occurrences.map((occ) => (
                <li key={occ.id}>
                  <button
                    type="button"
                    disabled={!occ.is_bookable}
                    onClick={() => setSelectedId(occ.id)}
                    className={cn(
                      "w-full rounded-xl border px-4 py-4 text-left transition",
                      selectedId === occ.id
                        ? "border-accent bg-accent-soft/40"
                        : "border-accent-soft bg-surface/50 hover:border-accent-soft",
                      !occ.is_bookable && "opacity-50 cursor-not-allowed",
                    )}
                  >
                    <span className="font-medium text-ink">{occ.starts_at_label}</span>
                    <span className="mt-1 block text-sm text-ink-muted">
                      {occ.is_bookable
                        ? `${occ.seats_available} seats left · ${occ.price_formatted}`
                        : occ.status === "full"
                          ? "Full"
                          : "Unavailable"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            <Button
              className="mt-8 w-full"
              size="lg"
              disabled={!selectedId || checkingOut}
              onClick={handleReserve}
            >
              {checkingOut
                ? "Processing…"
                : isAuthenticated()
                  ? "Reserve seat — checkout"
                  : "Sign in to reserve"}
            </Button>
          </GlassPanel>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
