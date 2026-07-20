"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Check, Users } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { MediaImage } from "@/components/marketing/media-image";
import { api, ApiError, type ThemedEvent, type ThemedEventOccurrence } from "@/lib/api";
import { themedEventImageUrl } from "@/lib/themed-event-images";
import { isAuthenticated } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { ThemedEventMobileReserveBar } from "@/components/themed-events/themed-event-mobile-reserve-bar";
import { EventRemainingTime } from "@/components/themed-events/event-remaining-time";
import { CardPaymentModal } from "@/components/themed-events/card-payment-modal";

const LOW_SEATS = 5;

export function ThemedEventDetailContent({ slug }: { slug: string }) {
  const router = useRouter();
  const [themedEvent, setThemedEvent] = useState<ThemedEvent | null>(null);
  const [occurrences, setOccurrences] = useState<ThemedEventOccurrence[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [paymentNote, setPaymentNote] = useState<string | null>(null);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [payment, setPayment] = useState<{ clientSecret: string; amountLabel: string } | null>(
    null,
  );

  useEffect(() => {
    api
      .getPaymentConfig()
      .then((r) => {
        setPaymentNote(r.data.message);
        setPublishableKey(r.data.publishable_key);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!slug) return;
    api
      .getThemedEvent(slug)
      .then((r) => {
        setThemedEvent(r.data.themed_event);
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
      router.push(`/login?redirect=/themed-events/${slug}`);
      return;
    }
    setCheckingOut(true);
    setError(null);
    try {
      const res = await api.checkout(selectedId);
      if (res.client_secret) {
        const occ = occurrences.find((o) => o.id === selectedId);
        setPayment({
          clientSecret: res.client_secret,
          amountLabel: occ?.price_formatted ?? themedEvent?.price_formatted ?? "",
        });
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

  if (!themedEvent) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <p className="text-ink-muted">Themed Event not found</p>
        <Link href="/themed-events">
          <Button variant="secondary">Back to themed events</Button>
        </Link>
      </div>
    );
  }

  const authed = isAuthenticated();
  const selectedOcc = occurrences.find((o) => o.id === selectedId) ?? null;
  const bookableCount = occurrences.filter((o) => o.is_bookable).length;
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
    <div data-page="themed-event-detail" className="mx-auto max-w-5xl pb-28 md:pb-0">
      <Link
        href="/themed-events"
        className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        All themed events
      </Link>

      {/* Hero */}
      <GlassPanel className="mt-6 overflow-hidden p-0">
        <MediaImage
          src={themedEventImageUrl(themedEvent.slug, themedEvent.image_url)}
          alt={themedEvent.title}
          aspect="aspect-[21/9]"
          className="rounded-none"
        />
        <div className="p-6 sm:p-8">
          <h1 className="font-display text-2xl text-ink sm:text-3xl">{themedEvent.title}</h1>
          <p className="mt-3 leading-relaxed text-ink-muted">{themedEvent.description}</p>
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-muted">
            <span className="flex items-center gap-2">
              <Calendar size={16} className="text-accent" />
              {themedEvent.schedule_label}
            </span>
            <span className="flex items-center gap-2">
              <Users size={16} className="text-accent" />
              Up to {themedEvent.capacity} guests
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

      {/* Booking: date list (left) + sticky summary (right) */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <GlassPanel className="p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl text-ink">Choose a date</h2>
            {bookableCount > 0 && (
              <span className="text-xs text-ink-muted">
                {bookableCount} {bookableCount === 1 ? "date" : "dates"} open
              </span>
            )}
          </div>

          {occurrences.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">
              No upcoming dates — check back soon.
            </p>
          ) : (
            <div
              role="radiogroup"
              aria-label="Available dates"
              className="mt-4 space-y-2"
            >
              {occurrences.map((occ) => (
                <OccurrenceOption
                  key={occ.id}
                  occ={occ}
                  selected={selectedId === occ.id}
                  onSelect={() => setSelectedId(occ.id)}
                />
              ))}
            </div>
          )}
        </GlassPanel>

        {/* Summary — sticky sidebar on desktop, stacked on tablet, hidden on
            mobile (the fixed reserve bar takes over below md). */}
        <aside className="hidden md:block lg:sticky lg:top-24">
          <GlassPanel className="p-6">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-2xl text-ink">
                {themedEvent.price_formatted}
              </span>
              <span className="text-sm text-ink-muted">per seat</span>
            </div>

            <div className="mt-4 rounded-xl border border-accent-soft/70 bg-surface/50 p-4">
              {selectedOcc ? (
                <>
                  <p className="flex items-center gap-2 text-sm font-medium text-ink">
                    <Calendar size={15} className="shrink-0 text-accent" />
                    {selectedOcc.starts_at_label}
                  </p>
                  {selectedOcc.room_phase !== "ended" && (
                    <EventRemainingTime
                      startsAt={selectedOcc.starts_at}
                      endsAt={selectedOcc.ends_at}
                      status={selectedOcc.room_phase}
                      className="mt-1.5 pl-[23px]"
                    />
                  )}
                  <p className="mt-1.5 pl-[23px] text-sm text-ink-muted">
                    {selectedOcc.seats_available} of {themedEvent.capacity} seats left
                  </p>
                </>
              ) : (
                <p className="text-sm text-ink-muted">
                  Select a date to continue.
                </p>
              )}
            </div>

            <Button
              className="mt-5 w-full"
              size="lg"
              disabled={!selectedId || checkingOut}
              onClick={handleReserve}
            >
              {reserveLabel}
            </Button>

            <p className="mt-3 text-center text-xs text-ink-muted">
              {paymentNote ?? "Secure checkout · cancel anytime before the themed event."}
            </p>
          </GlassPanel>
        </aside>
      </div>

      <ThemedEventMobileReserveBar
        title={selectedOcc ? selectedOcc.starts_at_label : "Select a date"}
        subtitle={
          selectedOcc
            ? `${selectedOcc.seats_available} seats left · ${selectedOcc.price_formatted}`
            : `${themedEvent.price_formatted} per seat`
        }
        actionLabel={reserveLabelCompact}
        onClick={handleReserve}
        disabled={!selectedId || checkingOut}
        aboveBottomNav={authed}
        className="md:hidden"
      />

      <CardPaymentModal
        open={payment !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPayment(null);
        }}
        clientSecret={payment?.clientSecret ?? null}
        publishableKey={publishableKey}
        amountLabel={payment?.amountLabel ?? ""}
        onSuccess={() => {
          setPayment(null);
          router.push("/bookings?confirmed=1");
        }}
      />
    </div>
  );
}

function OccurrenceOption({
  occ,
  selected,
  onSelect,
}: {
  occ: ThemedEventOccurrence;
  selected: boolean;
  onSelect: () => void;
}) {
  const lowSeats = occ.is_bookable && occ.seats_available <= LOW_SEATS;
  const isLive = occ.room_phase === "live";

  const seatsText = lowSeats
    ? `Only ${occ.seats_available} seats left`
    : `${occ.seats_available} seats left`;

  const seatLine = occ.is_bookable
    ? isLive
      ? `Happening now · ${seatsText}`
      : seatsText
    : occ.status === "full"
      ? "Full"
      : "Unavailable";

  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={!occ.is_bookable}
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        selected
          ? "border-accent bg-accent-soft/30 ring-1 ring-accent"
          : "border-accent-soft bg-surface/50 hover:border-accent hover:bg-accent-soft/15",
        !occ.is_bookable && "cursor-not-allowed opacity-50 hover:border-accent-soft hover:bg-surface/50",
      )}
    >
      <span
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition",
          selected ? "border-accent bg-accent" : "border-accent-soft",
        )}
        aria-hidden
      >
        {selected && (
          <Check size={12} strokeWidth={3} className="text-[var(--accent-fg,#1a1614)]" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-medium text-ink">
            {occ.starts_at_label}
          </span>
          {isLive && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sage/25 px-2 py-0.5 text-[11px] font-medium text-sage">
              <span className="h-1.5 w-1.5 rounded-full bg-sage motion-reduce:animate-none animate-pulse" />
              Live
            </span>
          )}
        </span>
        <span
          className={cn(
            "mt-0.5 block text-xs",
            lowSeats ? "font-medium text-danger" : "text-ink-muted",
          )}
        >
          {seatLine}
        </span>
      </span>

      <span className="shrink-0 text-sm font-medium text-ink">
        {occ.price_formatted}
      </span>
    </button>
  );
}
