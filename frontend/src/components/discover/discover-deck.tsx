"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DiscoverCard } from "@/components/discover/discover-card";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { DiscoverProfile } from "@/lib/api";
import { cn } from "@/lib/utils";

type DiscoverDeckProps = {
  profiles: DiscoverProfile[];
  onAction: (profile: DiscoverProfile, action: "curious" | "not_now") => void;
  actingId: number | null;
  className?: string;
};

/**
 * A focused, one-at-a-time deck for the daily curated set. Rather than a long
 * grid the user must scroll through, each profile gets the full stage; acting on
 * a card advances the deck, and the progress dots jump straight to any profile —
 * so even the last introduction is one tap away with no scrolling.
 */
export function DiscoverDeck({
  profiles,
  onAction,
  actingId,
  className,
}: DiscoverDeckProps) {
  const [active, setActive] = useState(0);
  const reduceMotion = useReducedMotion();
  // On mobile the deck fills the viewport (no page scroll); on desktop it keeps
  // its natural, centered height.
  const fill = useMediaQuery("(max-width: 767px)");

  const total = profiles.length;
  if (total === 0) return null;

  // `active` can point past the end after a card is acted on and removed; clamp
  // for display so the next profile slides into view automatically.
  const idx = Math.min(active, total - 1);
  const profile = profiles[idx];
  const go = (n: number) => setActive(Math.max(0, Math.min(total - 1, n)));

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-xl",
        fill && "flex min-h-0 flex-col",
        className,
      )}
      role="group"
      aria-roledescription="deck"
      aria-label="Curated introductions"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(idx - 1);
        if (e.key === "ArrowRight") go(idx + 1);
      }}
    >
      {total > 1 && (
        <div className="mb-4 flex shrink-0 flex-wrap items-center justify-center gap-1.5">
          {profiles.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => go(i)}
              aria-label={`View introduction ${i + 1} of ${total}`}
              aria-current={i === idx}
              className={cn(
                "h-1.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                i === idx ? "w-6 bg-accent" : "w-1.5 bg-accent-soft hover:bg-accent/50",
              )}
            />
          ))}
        </div>
      )}

      <div className={cn("relative", fill && "min-h-0 flex-1")}>
        {total > 1 && (
          <>
            <DeckArrow
              dir="prev"
              onClick={() => go(idx - 1)}
              disabled={idx === 0}
              className="absolute right-full top-1/2 mr-3 -translate-y-1/2 max-lg:hidden"
            />
            <DeckArrow
              dir="next"
              onClick={() => go(idx + 1)}
              disabled={idx === total - 1}
              className="absolute left-full top-1/2 ml-3 -translate-y-1/2 max-lg:hidden"
            />
          </>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={profile.id}
            className={cn(fill && "h-full")}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <DiscoverCard
              profile={profile}
              onCurious={() => onAction(profile, "curious")}
              onNotNow={() => onAction(profile, "not_now")}
              disabled={actingId === profile.id}
              fill={fill}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {total > 1 && (
        <div className="mt-4 flex shrink-0 items-center justify-center gap-4 lg:hidden">
          <DeckArrow dir="prev" onClick={() => go(idx - 1)} disabled={idx === 0} />
          <span className="text-xs tabular-nums text-ink-muted">
            {idx + 1} of {total}
          </span>
          <DeckArrow
            dir="next"
            onClick={() => go(idx + 1)}
            disabled={idx === total - 1}
          />
        </div>
      )}
    </div>
  );
}

function DeckArrow({
  dir,
  onClick,
  disabled,
  className,
}: {
  dir: "prev" | "next";
  onClick: () => void;
  disabled: boolean;
  className?: string;
}) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "prev" ? "Previous introduction" : "Next introduction"}
      className={cn(
        "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
        "border border-accent-soft/70 bg-surface/90 text-ink shadow-[var(--shadow-soft)] backdrop-blur-md",
        "transition-all duration-300 ease-[var(--ease-premium)]",
        "hover:border-accent hover:bg-surface hover:shadow-[var(--shadow-lift)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        "disabled:pointer-events-none disabled:opacity-30",
        "active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100",
        className,
      )}
    >
      <Icon size={18} aria-hidden />
    </button>
  );
}
