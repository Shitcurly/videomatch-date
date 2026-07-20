"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CreditCard,
  Crown,
  Shield,
  Sparkles,
  UserRound,
} from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { api, ApiError, type MembershipPlan, type MembershipStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

type TierKey = "guest" | "member" | "atelier";

const TIER_COPY: Record<
  TierKey,
  {
    icon: typeof Sparkles;
    blurb: string;
    features: string[];
    priceFallback: string;
  }
> = {
  guest: {
    icon: UserRound,
    blurb: "Start free and explore curated introductions.",
    features: [
      "1 intro reel",
      "1 themed event / month",
      "3 weekly introductions",
      "Messages with matches",
    ],
    priceFallback: "Free",
  },
  member: {
    icon: Sparkles,
    blurb: "Unlimited rooms and daily curated intros.",
    features: [
      "Everything in Guest",
      "Unlimited themed events",
      "7 daily introductions",
      "Voice notes in chat",
    ],
    priceFallback: "$29 / mo",
  },
  atelier: {
    icon: Crown,
    blurb: "Priority access and curator-guided presence.",
    features: [
      "Everything in Member",
      "Resonance insights",
      "Priority themed event seats",
      "Quarterly curator check-in",
    ],
    priceFallback: "$79 / mo",
  },
};

function formatRenewal(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function MembershipSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <GlassPanel className="p-6">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-3 h-8 w-40" />
        <Skeleton className="mt-3 h-4 w-56" />
      </GlassPanel>
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <GlassPanel key={i} className="p-6">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="mt-3 h-8 w-20" />
            <Skeleton className="mt-6 h-24 w-full" />
            <Skeleton className="mt-6 h-10 w-full rounded-full" />
          </GlassPanel>
        ))}
      </div>
    </div>
  );
}

function StatusHero({
  membership,
  busy,
  onOpenPortal,
}: {
  membership: MembershipStatus;
  busy: boolean;
  onOpenPortal: () => void;
}) {
  const renewal = formatRenewal(membership.subscription?.current_period_end);
  const cancelled = Boolean(membership.subscription?.cancelled_at);
  const statusLabel = cancelled
    ? "Cancelling"
    : membership.is_paid
      ? "Active"
      : "Free";

  return (
    <GlassPanel className="overflow-hidden p-0">
      <div className="bg-gradient-to-br from-accent/15 via-surface/80 to-surface/60 px-5 py-5 sm:px-7 sm:py-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                Your plan
              </p>
              <Badge
                variant={membership.is_paid && !cancelled ? "accent" : "muted"}
                className={cn(
                  cancelled && "bg-amber-500/15 text-amber-200",
                  membership.is_paid && !cancelled && "bg-sage/25 text-sage",
                )}
              >
                {statusLabel}
              </Badge>
            </div>
            <h2 className="font-display mt-2 text-2xl text-ink sm:text-3xl">
              {membership.tier_label}
            </h2>
            {renewal && (
              <p className="mt-2 text-sm text-ink-muted">
                {cancelled ? "Access continues until" : "Renews"} {renewal}
              </p>
            )}
            {!membership.stripe_enabled && (
              <p className="mt-3 max-w-md text-sm text-ink-muted">
                Dev mode: memberships activate without Stripe until payment keys
                are configured.
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            {membership.is_paid && membership.stripe_enabled && (
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={onOpenPortal}
                className="gap-2"
              >
                <CreditCard size={15} aria-hidden />
                Manage billing
              </Button>
            )}
            {!membership.is_paid && (
              <p className="text-sm text-ink-muted sm:text-right">
                Upgrade below for unlimited rooms.
              </p>
            )}
          </div>
        </div>
      </div>
    </GlassPanel>
  );
}

function PlanCard({
  tier,
  plan,
  currentTier,
  recommended,
  busy,
  onSelect,
}: {
  tier: TierKey;
  plan?: MembershipPlan;
  currentTier: TierKey;
  recommended?: boolean;
  busy: boolean;
  onSelect?: (tier: "member" | "atelier") => void;
}) {
  const copy = TIER_COPY[tier];
  const Icon = copy.icon;
  const isCurrent = currentTier === tier;
  const isGuest = tier === "guest";
  const price = plan?.price_formatted
    ? `${plan.price_formatted}/mo`
    : copy.priceFallback;
  const label = plan?.label ?? (tier === "guest" ? "Guest" : tier === "member" ? "Member" : "Atelier");

  const canUpgrade =
    !isGuest &&
    onSelect &&
    !isCurrent &&
    (currentTier === "guest" ||
      (currentTier === "member" && tier === "atelier"));

  const ctaLabel = (() => {
    if (isCurrent) return "Current plan";
    if (isGuest) return "Included free";
    if (currentTier === "atelier" && tier === "member") return "Included in Atelier";
    if (canUpgrade) return `Upgrade to ${label}`;
    return label;
  })();

  return (
    <GlassPanel
      className={cn(
        "relative flex h-full flex-col p-4 sm:p-5",
        "transition-shadow duration-300",
        recommended && !isCurrent && "ring-2 ring-accent bg-surface-tint/60",
        isCurrent && "ring-2 ring-sage/70",
      )}
    >
      {(recommended || isCurrent) && (
        <div className="absolute -top-2.5 left-5">
          <Badge variant={isCurrent ? "muted" : "accent"} className="shadow-sm">
            {isCurrent ? "Current" : "Recommended"}
          </Badge>
        </div>
      )}

      <div className="flex items-start justify-between gap-3 pt-1">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <Icon size={18} aria-hidden />
            </span>
            <h3 className="font-display text-xl text-ink">{label}</h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">{copy.blurb}</p>
        </div>
      </div>

      <p className="mt-4 font-display text-2xl text-ink sm:text-3xl">
        {isGuest ? (
          "Free"
        ) : (
          <>
            {price.replace("/mo", "")}
            <span className="ml-1 text-sm font-sans font-normal text-ink-muted sm:text-base">
              /mo
            </span>
          </>
        )}
      </p>

      <ul className="mt-4 flex-1 space-y-2">
        {copy.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-sm text-ink">
            <Check
              size={15}
              className="mt-0.5 shrink-0 text-sage"
              strokeWidth={2.5}
              aria-hidden
            />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      {isGuest ? (
        <div className="mt-5 rounded-full border border-accent-soft/70 px-4 py-2 text-center text-sm font-medium text-ink-muted">
          {ctaLabel}
        </div>
      ) : (
        <Button
          className="mt-5 w-full"
          variant={recommended && !isCurrent ? "primary" : "secondary"}
          disabled={busy || isCurrent || !canUpgrade}
          onClick={() => onSelect?.(tier as "member" | "atelier")}
        >
          {ctaLabel}
        </Button>
      )}
    </GlassPanel>
  );
}

export function MembershipSettingsContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const cancelled = searchParams.get("cancelled") === "1";

  const [membership, setMembership] = useState<MembershipStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadMembership = useCallback(() => {
    return api
      .getMembership()
      .then((r) => setMembership(r.data))
      .catch((e: ApiError) => setError(e.message));
  }, []);

  useEffect(() => {
    setLoading(true);
    const tasks: Promise<unknown>[] = [loadMembership()];

    if (sessionId) {
      tasks.push(
        api
          .confirmMembership(sessionId)
          .then((r) => {
            setMembership(r.data);
            setMessage("Membership activated. Welcome to VideoMatch.");
          })
          .catch((e: ApiError) => setError(e.message)),
      );
    }

    Promise.all(tasks).finally(() => setLoading(false));
  }, [sessionId, loadMembership]);

  useEffect(() => {
    if (cancelled) {
      setMessage("Checkout cancelled. No charge was made.");
    }
  }, [cancelled]);

  async function startCheckout(tier: "member" | "atelier") {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.checkoutMembership(tier);
      if (res.checkout_url) {
        window.location.href = res.checkout_url;
        return;
      }
      if (res.data) {
        setMembership(res.data);
      } else {
        await loadMembership();
      }
      setMessage(res.message);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Checkout failed");
    } finally {
      setBusy(false);
    }
  }

  async function openPortal() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.openMembershipPortal();
      window.location.href = res.portal_url;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not open billing portal");
    } finally {
      setBusy(false);
    }
  }

  const currentTier = (membership?.tier ?? "guest") as TierKey;
  const planByTier = Object.fromEntries(
    (membership?.plans ?? []).map((p) => [p.tier, p]),
  ) as Partial<Record<"member" | "atelier", MembershipPlan>>;

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-5xl" data-page="membership">
        <div className="mb-4 sm:mb-6">
          <Link
            href="/settings"
            className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition hover:text-ink"
          >
            <ArrowLeft size={14} aria-hidden />
            Settings
          </Link>
          <h1 className="font-display mt-2 text-2xl text-ink sm:text-3xl">
            Membership
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
            Transparent pricing — no pay-to-be-seen, no boost auctions.
          </p>
        </div>

        {message && (
          <p
            className="mb-4 rounded-xl border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-ink"
            role="status"
          >
            {message}
          </p>
        )}
        {error && (
          <p
            className="mb-4 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger"
            role="alert"
          >
            {error}
          </p>
        )}

        {loading && <MembershipSkeleton />}

        {membership && !loading && (
          <div className="space-y-4 sm:space-y-6">
            <StatusHero
              membership={membership}
              busy={busy}
              onOpenPortal={() => void openPortal()}
            />

            <div>
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg text-ink sm:text-xl">
                    Choose your plan
                  </h2>
                  <p className="mt-0.5 text-sm text-ink-muted">
                    Upgrade anytime. Cancel from billing when you need to.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3 md:gap-4">
                <PlanCard tier="guest" currentTier={currentTier} busy={busy} />
                <PlanCard
                  tier="member"
                  plan={planByTier.member}
                  currentTier={currentTier}
                  recommended={currentTier === "guest"}
                  busy={busy}
                  onSelect={startCheckout}
                />
                <PlanCard
                  tier="atelier"
                  plan={planByTier.atelier}
                  currentTier={currentTier}
                  recommended={currentTier === "member"}
                  busy={busy}
                  onSelect={startCheckout}
                />
              </div>
            </div>

            <GlassPanel className="p-4 sm:p-5">
              <div className="flex gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                  <Shield size={16} aria-hidden />
                </span>
                <div>
                  <h3 className="font-display text-base text-ink">
                    Built for presence, not pressure
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    Membership unlocks more curated introductions and themed
                    event seats. Visibility is never sold.
                  </p>
                </div>
              </div>
            </GlassPanel>
          </div>
        )}
      </div>
    </AppShell>
  );
}
