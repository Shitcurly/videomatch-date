"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  HeartHandshake,
  KeyRound,
  LifeBuoy,
  MapPin,
  Palette,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { AppearanceSettings } from "@/components/theme/appearance-settings";
import { DatingPreferences } from "@/components/settings/dating-preferences";
import { LocationSettings } from "@/components/settings/location-settings";
import { SetPasswordSettings } from "@/components/settings/set-password-settings";
import { SupportForm } from "@/components/settings/support-form";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { api, type MembershipStatus } from "@/lib/api";
import { cn } from "@/lib/utils";

type SectionId =
  | "appearance"
  | "matching"
  | "location"
  | "membership"
  | "account"
  | "support";

const SECTIONS: Array<{
  id: SectionId;
  label: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    id: "appearance",
    label: "Appearance",
    description: "Choose how VideoMatch looks on this device.",
    icon: Palette,
  },
  {
    id: "matching",
    label: "Matching",
    description: "Shape who appears in Discover. Only your age is shown to others.",
    icon: HeartHandshake,
  },
  {
    id: "location",
    label: "Location",
    description: "Used in event rooms so people can find matches near them.",
    icon: MapPin,
  },
  {
    id: "membership",
    label: "Membership",
    description: "Review your plan, renewals, and billing in one place.",
    icon: Sparkles,
  },
  {
    id: "account",
    label: "Account",
    description: "Manage email sign-in for your VideoMatch account.",
    icon: KeyRound,
  },
  {
    id: "support",
    label: "Support",
    description: "Billing, account, or safety — we’ll notify you in-app when we reply.",
    icon: LifeBuoy,
  },
];

function MembershipPanel() {
  const [membership, setMembership] = useState<MembershipStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getMembership()
      .then((r) => setMembership(r.data))
      .catch(() => setMembership(null))
      .finally(() => setLoading(false));
  }, []);

  const tier = membership?.tier ?? "guest";
  const isPaid = membership?.is_paid ?? false;
  const Icon = tier === "atelier" ? Crown : Sparkles;

  if (loading) {
    return <p className="text-sm text-ink-muted">Loading membership…</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
          <Icon size={18} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink">Current plan</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <Badge variant={isPaid ? "accent" : "muted"}>
              {membership?.tier_label ?? "Guest"}
            </Badge>
          </div>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-ink-muted">
        {isPaid
          ? "You’re on a paid plan. Open membership to manage renewals and billing."
          : "Upgrade to Member or Atelier for unlimited themed events and premium features."}
      </p>

      <Link href="/settings/membership" className="inline-flex">
        <Button variant={isPaid ? "secondary" : "primary"} size="sm" className="gap-1.5">
          {isPaid ? "Manage plan" : "View plans"}
          <ArrowRight size={14} aria-hidden />
        </Button>
      </Link>
    </div>
  );
}

function SettingsPanelHeader({
  icon: Icon,
  label,
  description,
}: {
  icon: LucideIcon;
  label: string;
  description: string;
}) {
  return (
    <header className="flex items-start gap-3 border-b border-accent-soft/50 pb-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft/70 text-accent">
        <Icon size={18} aria-hidden />
      </span>
      <div className="min-w-0 pt-0.5">
        <h2 className="font-display text-xl leading-tight text-ink">{label}</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-muted">{description}</p>
      </div>
    </header>
  );
}

function sectionFromHash(): SectionId {
  if (typeof window === "undefined") return "appearance";
  const hash = window.location.hash.replace(/^#/, "");
  if (SECTIONS.some((s) => s.id === hash)) return hash as SectionId;
  return "appearance";
}

function SectionContent({ section }: { section: SectionId }) {
  switch (section) {
    case "appearance":
      return <AppearanceSettings compact hideHeader />;
    case "matching":
      return <DatingPreferences embedded />;
    case "location":
      return <LocationSettings embedded />;
    case "membership":
      return <MembershipPanel />;
    case "account":
      return <SetPasswordSettings embedded />;
    case "support":
      return <SupportForm embedded />;
    default:
      return null;
  }
}

export default function SettingsPage() {
  const [section, setSection] = useState<SectionId>("appearance");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    setSection(sectionFromHash());
    function onHashChange() {
      setSection(sectionFromHash());
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function selectSection(id: SectionId) {
    setSection(id);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${id}`);
    }
  }

  const active = useMemo(
    () => SECTIONS.find((s) => s.id === section) ?? SECTIONS[0],
    [section],
  );

  return (
    <AppShell>
      <div data-page="settings" className="mx-auto flex w-full max-w-5xl flex-col gap-4 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm text-ink-muted">Settings</p>
            <h1 className="font-display mt-1 text-2xl text-ink sm:text-3xl">Preferences</h1>
            <p className="mt-1 max-w-md text-sm text-ink-muted">
              Switch sections in place — the panel size never changes.
            </p>
          </div>
          <Link
            href="/profile"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            <ArrowLeft size={14} aria-hidden />
            Back to profile
          </Link>
        </div>

        <nav
          aria-label="Preferences sections"
          className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 lg:hidden"
        >
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            const selected = item.id === section;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectSection(item.id)}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "relative inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  selected
                    ? "text-[var(--accent-fg,#1a1614)]"
                    : "bg-accent-soft/50 text-ink-muted hover:bg-accent-soft hover:text-ink",
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="settings-mobile-pill"
                    className="absolute inset-0 rounded-full bg-accent shadow-[var(--shadow-accent)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative z-[1] inline-flex items-center gap-1.5">
                  <Icon size={14} aria-hidden />
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/*
          Locked frame: equal min/max/height via CSS class so flex children
          (and Framer exit animations) can never stretch the red-box area.
        */}
        <GlassPanel
          data-settings-workspace
          className="settings-workspace w-full overflow-hidden p-0"
        >
          <div className="settings-workspace-inner flex h-full min-h-0 w-full">
            <nav
              aria-label="Preferences sections"
              className="hidden h-full w-[13.75rem] shrink-0 flex-col overflow-y-auto border-r border-accent-soft/50 p-2 lg:flex"
            >
              {SECTIONS.map((item) => {
                const Icon = item.icon;
                const selected = item.id === section;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    aria-current={selected ? "page" : undefined}
                    className={cn(
                      "relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      selected ? "text-ink" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    {selected && (
                      <motion.span
                        layoutId="settings-rail-active"
                        className="absolute inset-0 rounded-xl bg-accent-soft/75"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      />
                    )}
                    <span
                      className={cn(
                        "relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                        selected
                          ? "bg-accent/20 text-accent"
                          : "bg-muted-fill/80 text-ink-muted",
                      )}
                    >
                      <Icon size={15} aria-hidden />
                    </span>
                    <span className="relative z-[1] text-sm font-medium leading-none">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
              <div className="shrink-0 px-5 pt-5 sm:px-6 sm:pt-6">
                <SettingsPanelHeader
                  icon={active.icon}
                  label={active.label}
                  description={active.description}
                />
              </div>

              {/* Absolute scroll layer: content height never affects the frame */}
              <div className="relative min-h-0 flex-1">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={section}
                    initial={
                      reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{
                      duration: reduceMotion ? 0.1 : 0.18,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute inset-0 overflow-y-auto overscroll-contain px-5 py-5 scrollbar-none sm:px-6 sm:pb-6"
                  >
                    <SectionContent section={section} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </GlassPanel>
      </div>
    </AppShell>
  );
}
