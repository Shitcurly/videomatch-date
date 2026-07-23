"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Check, ChevronDown, Ticket, Users } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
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
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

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
  const imageSrc = themedEventImageUrl(themedEvent.slug, themedEvent.image_url);
  const description = themedEvent.description?.trim() ?? "";
  const descriptionLong = description.length > 160;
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
    <div data-page="themed-event-detail" className="mx-auto max-w-5xl pb-28 md:pb-8">
      <Link
        href="/themed-events"
        className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        All themed events
      </Link>

      {/* Compact header — thumbnail + key facts, booking-first */}
      <GlassPanel className="mt-3 overflow-hidden p-4 sm:mt-4 sm:p-5">
        <div className="flex gap-3.5 sm:gap-4">
          <div className="relative h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-surface-tint sm:h-24 sm:w-24">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageSrc}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              loading="eager"
              decoding="async"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="font-display text-lg leading-snug text-ink sm:text-2xl">
              {themedEvent.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} className="shrink-0 text-accent" />
                {themedEvent.schedule_label}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users size={14} className="shrink-0 text-accent" />
                Up to {themedEvent.capacity}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <Ticket size={14} className="shrink-0 text-accent" />
                {themedEvent.price_formatted} / seat
              </span>
            </div>
          </div>
        </div>

        {description && (
          <div className="mt-3 border-t border-accent-soft/50 pt-3">
            <p
              className={cn(
                "text-sm leading-relaxed text-ink-muted",
                !descriptionExpanded && descriptionLong && "line-clamp-2",
              )}
            >
              {description}
            </p>
            {descriptionLong && (
              <button
                type="button"
                onClick={() => setDescriptionExpanded((v) => !v)}
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                {descriptionExpanded ? "Show less" : "Read more"}
                <ChevronDown
                  size={14}
                  className={cn("transition-transform", descriptionExpanded && "rotate-180")}
                />
              </button>
            )}
          </div>
        )}
      </GlassPanel>

      {error && (
        <p
          className="mt-4 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger"
          role="alert"
        >
          {error}
        </p>
      )}

      {/* Booking — primary action above the fold */}
      <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,320px)] lg:items-start lg:gap-5">
        <GlassPanel className="p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <h2 className="font-display text-lg text-ink sm:text-xl">Choose a date</h2>
              <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
                Pick a session, then reserve your seat
              </p>
            </div>
            {bookableCount > 0 && (
              <span className="shrink-0 rounded-full bg-accent-soft/80 px-2.5 py-1 text-[11px] font-medium text-ink sm:text-xs">
                {bookableCount} open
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
              className="mt-3 max-h-[min(52vh,28rem)] space-y-2 overflow-y-auto pr-0.5 scrollbar-none sm:mt-4"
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

        <aside className="hidden md:block lg:sticky lg:top-20">
          <BookingSummary
            themedEvent={themedEvent}
            selectedOcc={selectedOcc}
            reserveLabel={reserveLabel}
            paymentNote={paymentNote}
            checkingOut={checkingOut}
            disabled={!selectedId || checkingOut}
            onReserve={handleReserve}
          />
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

function BookingSummary({
  themedEvent,
  selectedOcc,
  reserveLabel,
  paymentNote,
  checkingOut,
  disabled,
  onReserve,
}: {
  themedEvent: ThemedEvent;
  selectedOcc: ThemedEventOccurrence | null;
  reserveLabel: string;
  paymentNote: string | null;
  checkingOut: boolean;
  disabled: boolean;
  onReserve: () => void;
}) {
  return (
    <GlassPanel className="p-5">
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
        Your reservation
      </p>

      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-3xl text-ink">
          {selectedOcc?.price_formatted ?? themedEvent.price_formatted}
        </span>
        <span className="text-sm text-ink-muted">per seat</span>
      </div>

      <div className="mt-4 rounded-xl border border-accent-soft/70 bg-surface/50 p-3.5">
        {selectedOcc ? (
          <>
            <p className="flex items-start gap-2 text-sm font-medium text-ink">
              <Calendar size={15} className="mt-0.5 shrink-0 text-accent" />
              <span>{selectedOcc.starts_at_label}</span>
            </p>
            {selectedOcc.room_phase !== "ended" && (
              <EventRemainingTime
                startsAt={selectedOcc.starts_at}
                endsAt={selectedOcc.ends_at}
                status={selectedOcc.room_phase}
                variant="inline"
                className="mt-2 pl-[23px]"
              />
            )}
            <p className="mt-2 pl-[23px] text-sm text-ink-muted">
              {selectedOcc.seats_available} of {themedEvent.capacity} seats left
            </p>
          </>
        ) : (
          <p className="text-sm text-ink-muted">Select a date to see your summary.</p>
        )}
      </div>

      <Button
        className="mt-4 w-full"
        size="lg"
        disabled={disabled}
        onClick={onReserve}
      >
        {checkingOut ? "Processing…" : reserveLabel}
      </Button>

      <p className="mt-3 text-center text-[11px] leading-relaxed text-ink-muted">
        {paymentNote ?? "Secure checkout · cancel anytime before the themed event."}
      </p>
    </GlassPanel>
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
    ? `Only ${occ.seats_available} left`
    : `${occ.seats_available} seats left`;

  const seatLine = occ.is_bookable
    ? isLive
      ? `Live now · ${seatsText}`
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
        "flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition sm:px-4 sm:py-3",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        selected
          ? "border-accent bg-accent-soft/30 ring-1 ring-accent"
          : "border-accent-soft bg-surface/50 hover:border-accent hover:bg-accent-soft/15",
        !occ.is_bookable &&
          "cursor-not-allowed opacity-50 hover:border-accent-soft hover:bg-surface/50",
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
          <span className="truncate text-sm font-medium text-ink sm:text-base">
            {occ.starts_at_label}
          </span>
          {isLive && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sage/25 px-2 py-0.5 text-[10px] font-medium text-sage sm:text-[11px]">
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

      <span className="shrink-0 text-sm font-semibold text-ink">{occ.price_formatted}</span>
    </button>
  );
}
