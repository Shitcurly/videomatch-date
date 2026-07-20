"use client";

import Link from "next/link";
import { Check, Crown, Sparkles, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Badge } from "@/components/ui/badge";
import { useAuthSession } from "@/hooks/use-auth-session";
import { cn } from "@/lib/utils";

const tiers = [
  {
    name: "Guest",
    price: "Free",
    icon: UserRound,
    features: ["1 intro reel", "1 themed event / month", "3 weekly introductions"],
  },
  {
    name: "Member",
    price: "$29",
    period: "/mo",
    icon: Sparkles,
    features: ["Unlimited themed events", "7 daily introductions", "Voice notes"],
    highlighted: true,
  },
  {
    name: "Atelier",
    price: "$79",
    period: "/mo",
    icon: Crown,
    features: [
      "Resonance insights",
      "Priority themed events",
      "Quarterly curator check-in",
    ],
  },
];

export function MembershipTeaser() {
  const { ready, authed } = useAuthSession();

  return (
    <section className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <p className="text-center text-sm font-medium uppercase tracking-[0.2em] text-accent">
          Membership
        </p>
        <h2 className="font-display mt-4 text-center text-3xl text-ink md:text-4xl">
          Transparent, never exploitative
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-center text-ink-muted">
          No pay-to-be-seen. No boost auctions. Premium means better experiences.
        </p>

        <div className="mt-14 grid gap-5 md:grid-cols-3 md:gap-6">
          {tiers.map((tier) => {
            const Icon = tier.icon;
            return (
              <GlassPanel
                key={tier.name}
                className={cn(
                  "relative flex flex-col p-7 sm:p-8",
                  tier.highlighted && "ring-2 ring-accent bg-surface-tint/70",
                )}
              >
                {tier.highlighted && (
                  <div className="absolute -top-2.5 left-6">
                    <Badge variant="accent">Most popular</Badge>
                  </div>
                )}
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
                    <Icon size={18} aria-hidden />
                  </span>
                  <h3 className="font-display text-xl text-ink">{tier.name}</h3>
                </div>
                <p className="mt-4 font-display text-3xl text-ink">
                  {tier.price}
                  {tier.period && (
                    <span className="ml-1 text-base font-sans font-normal text-ink-muted">
                      {tier.period}
                    </span>
                  )}
                </p>
                <ul className="mt-6 flex-1 space-y-2.5">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-ink">
                      <Check
                        size={16}
                        className="mt-0.5 shrink-0 text-sage"
                        strokeWidth={2.5}
                        aria-hidden
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </GlassPanel>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          {ready && authed ? (
            <Link href="/settings/membership">
              <Button size="lg">View membership plans</Button>
            </Link>
          ) : (
            <Link href="/register">
              <Button size="lg">Start free — upgrade anytime</Button>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
