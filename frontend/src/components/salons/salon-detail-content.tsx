"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Users } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/marketing/media-image";
import { api, ApiError, type Salon, type SalonOccurrence } from "@/lib/api";
import { salonImageUrl } from "@/lib/salon-images";
import { isAuthenticated } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { SalonMobileReserveBar } from "@/components/salons/salon-mobile-reserve-bar";

export function SalonDetailContent({ slug }: { slug: string }) {
  const router = useRouter();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [occurrences, setOccurrences] = useState<SalonOccurrence[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [paymentNote, setPaymentNote] = useState<string | null>(null);

  useEffect(() => {
    api
      .getPaymentConfig()
      .then((r) => setPaymentNote(r.data.message))
      .catch(() => {});
  }, []);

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
    return <p className="text-ink-muted">Loading…</p>;
  }

  if (!salon) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <p className="text-ink-muted">Salon not found</p>
        <Link href="/salons">
          <Button variant="secondary">Back to salons</Button>
        </Link>
      </div>
    );
  }

  const authed = isAuthenticated();
  const selectedOcc = occurrences.find((o) => o.id === selectedId) ?? null;
  const reserveLabel = checkingOut
    ? "Processing…"
    : authed
      ? "Reserve seat — checkout"
      : "Sign in to reserve";
  const reserveLabelCompact = checkingOut
    ? "Processing…"
    : authed
      ? "Reserve"
      : "Sign in";

  return (
    <div
      className={cn(
        // Room so the fixed mobile reserve bar never hides the last content.
        "pb-28 md:pb-0",
        !authed && "mx-auto max-w-4xl",
      )}
    >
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
          <p className="mt-4 text-ink-muted leading-relaxed">{salon.description}</p>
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
        <p
          className="mt-6 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}

      <GlassPanel className="mt-8 p-8">
        <h2 className="font-display text-xl text-ink">Choose a date</h2>
        <p className="mt-2 text-sm text-ink-muted">
          {salon.price_formatted} per seat
          {paymentNote ? ` · ${paymentNote}` : " · secure checkout"}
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
          className="mt-8 hidden w-full md:inline-flex"
          size="lg"
          disabled={!selectedId || checkingOut}
          onClick={handleReserve}
        >
          {reserveLabel}
        </Button>
      </GlassPanel>

      <SalonMobileReserveBar
        title={selectedOcc ? selectedOcc.starts_at_label : "Select a date"}
        subtitle={
          selectedOcc
            ? `${selectedOcc.seats_available} seats left · ${selectedOcc.price_formatted}`
            : `${salon.price_formatted} per seat`
        }
        actionLabel={reserveLabelCompact}
        onClick={handleReserve}
        disabled={!selectedId || checkingOut}
        aboveBottomNav={authed}
      />
    </div>
  );
}
