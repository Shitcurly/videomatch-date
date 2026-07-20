"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Crown, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { api, ApiError, type MembershipPlan, type MembershipStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

const TIER_FEATURES: Record<string, string[]> = {
  guest: ["1 intro reel", "1 themed event / month", "3 weekly introductions"],
  member: ["Unlimited themed events", "7 daily introductions", "Voice notes"],
  atelier: ["Resonance insights", "Priority themed events", "Quarterly curator check-in"],
};

function PlanCard({
  plan,
  currentTier,
  highlighted,
  busy,
  onSelect,
}: {
  plan: MembershipPlan;
  currentTier: string;
  highlighted?: boolean;
  busy: boolean;
  onSelect: (tier: "member" | "atelier") => void;
}) {
  const isCurrent = currentTier === plan.tier;
  const features = TIER_FEATURES[plan.tier] ?? [];

  return (
    <GlassPanel
      className={cn(
        "flex h-full flex-col p-6",
        highlighted && "ring-2 ring-accent bg-surface-tint",
        isCurrent && "ring-2 ring-sage",
      )}
    >
      <div className="flex items-center gap-2">
        {plan.tier === "atelier" ? (
          <Crown size={18} className="text-accent" />
        ) : (
          <Sparkles size={18} className="text-accent" />
        )}
        <h3 className="font-display text-xl text-ink">{plan.label}</h3>
      </div>
      <p className="mt-2 text-2xl font-medium text-accent">{plan.price_formatted}</p>
      <ul className="mt-4 flex-1 space-y-2 text-sm text-ink-muted">
        {features.map((feature) => (
          <li key={feature}>· {feature}</li>
        ))}
      </ul>
      <Button
        className="mt-6 w-full"
        variant={highlighted ? "primary" : "secondary"}
        disabled={busy || isCurrent}
        onClick={() => onSelect(plan.tier)}
      >
        {isCurrent ? "Current plan" : `Upgrade to ${plan.label}`}
      </Button>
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
            setMessage("Membership activated. Welcome!");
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

  return (
    <AppShell>
      <div className="mb-8">
        <p className="text-sm text-ink-muted">
          <Link href="/settings" className="hover:text-ink">
            Settings
          </Link>
          {" / Membership"}
        </p>
        <h1 className="font-display mt-1 text-3xl text-ink">Membership</h1>
        <p className="mt-2 max-w-lg text-ink-muted">
          Transparent pricing — no pay-to-be-seen, no boost auctions.
        </p>
      </div>

      {loading && <p className="text-ink-muted">Loading membership…</p>}
      {message && (
        <p className="mb-4 rounded-lg bg-muted-fill px-4 py-3 text-sm text-ink">{message}</p>
      )}
      {error && (
        <p className="mb-4 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
      )}

      {membership && !loading && (
        <>
          <GlassPanel className="mb-8 p-6">
            <p className="text-sm text-ink-muted">Your plan</p>
            <p className="font-display mt-1 text-2xl text-ink">{membership.tier_label}</p>
            {membership.subscription?.current_period_end && (
              <p className="mt-2 text-sm text-ink-muted">
                Renews{" "}
                {new Date(membership.subscription.current_period_end).toLocaleDateString(undefined, {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </p>
            )}
            {!membership.stripe_enabled && (
              <p className="mt-3 text-sm text-ink-muted">
                Dev mode: memberships activate without Stripe until payment keys are configured.
              </p>
            )}
            {membership.is_paid && membership.stripe_enabled && (
              <Button
                className="mt-4"
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => void openPortal()}
              >
                Manage billing in Stripe
              </Button>
            )}
          </GlassPanel>

          <div className="grid gap-6 md:grid-cols-2">
            {membership.plans.map((plan) => (
              <PlanCard
                key={plan.tier}
                plan={plan}
                currentTier={membership.tier}
                highlighted={plan.tier === "member"}
                busy={busy}
                onSelect={startCheckout}
              />
            ))}
          </div>

          <GlassPanel className="mt-8 p-6">
            <h2 className="font-display text-lg text-ink">Guest (free)</h2>
            <ul className="mt-3 space-y-1 text-sm text-ink-muted">
              {TIER_FEATURES.guest.map((feature) => (
                <li key={feature}>· {feature}</li>
              ))}
            </ul>
            {membership.tier === "guest" && (
              <p className="mt-3 text-sm text-sage">You are on the free Guest plan.</p>
            )}
          </GlassPanel>
        </>
      )}
    </AppShell>
  );
}
