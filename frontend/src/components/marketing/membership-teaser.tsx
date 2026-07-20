"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { GlassPanel } from "@/components/ui/glass-panel";
import { useAuthSession } from "@/hooks/use-auth-session";

const tiers = [
  {
    name: "Guest",
    price: "Free",
    features: ["1 intro reel", "1 themed event / month", "3 weekly introductions"],
  },
  {
    name: "Member",
    price: "$29 / mo",
    features: ["Unlimited themed events", "7 daily introductions", "Voice notes"],
    highlighted: true,
  },
  {
    name: "Atelier",
    price: "$79 / mo",
    features: ["Resonance insights", "Priority themed events", "Quarterly curator check-in"],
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

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {tiers.map((tier) => (
            <GlassPanel
              key={tier.name}
              className={`p-8 ${tier.highlighted ? "ring-2 ring-accent bg-surface-tint" : ""}`}
            >
              <h3 className="font-display text-xl text-ink">{tier.name}</h3>
              <p className="mt-2 text-2xl font-medium text-accent">{tier.price}</p>
              <ul className="mt-6 space-y-2 text-sm text-ink-muted">
                {tier.features.map((f) => (
                  <li key={f}>· {f}</li>
                ))}
              </ul>
            </GlassPanel>
          ))}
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
