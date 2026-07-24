"use client";

import { useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Check, Droplets, Heart, Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatResolvedLabel,
  THEME_OPTIONS,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";
import { useTheme } from "@/components/theme/theme-provider";

const icons: Record<ThemePreference, typeof Sun> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
  blush: Heart,
  ocean: Droplets,
};

function PalettePreview({ preview }: { preview: "blush" | "ocean" }) {
  if (preview === "blush") {
    return (
      <div className="flex h-20 flex-col gap-1.5 bg-canvas p-2">
        <div className="flex flex-1 gap-1">
          <div className="flex-1 rounded-md bg-blush-50" />
          <div className="flex-1 rounded-md bg-blush-100" />
          <div className="flex-1 rounded-md bg-blush-200" />
          <div className="flex-1 rounded-md bg-blush-300" />
          <div className="flex-1 rounded-md bg-blush-400" />
        </div>
        <div className="flex gap-2 px-0.5">
          <div className="h-2 flex-1 rounded-full bg-ink/70" />
          <div className="h-4 w-8 rounded-full bg-accent" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-20 flex-col gap-1.5 bg-canvas p-2">
      <div className="flex flex-1 gap-1">
        <div className="flex-1 rounded-md bg-ocean-50" />
        <div className="flex-1 rounded-md bg-ocean-100" />
        <div className="flex-1 rounded-md bg-ocean-200" />
        <div className="flex-1 rounded-md bg-ocean-300" />
        <div className="flex-1 rounded-md bg-ocean-400" />
      </div>
      <div className="flex gap-2 px-0.5">
        <div className="h-2 flex-1 rounded-full bg-ink/70" />
        <div className="h-4 w-8 rounded-full bg-accent" />
      </div>
    </div>
  );
}

function ThemePreview({ preview }: { preview: ResolvedTheme }) {
  return (
    <div
      data-theme={preview}
      className="pointer-events-none mt-4 overflow-hidden rounded-xl border border-[var(--glass-border)] shadow-[var(--shadow-soft)]"
      aria-hidden
    >
      {preview === "blush" || preview === "ocean" ? (
        <PalettePreview preview={preview} />
      ) : (
        <div className="flex h-20 gap-2 bg-canvas p-2.5">
          <div className="w-1/3 rounded-md bg-surface shadow-[var(--shadow-soft)]" />
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="h-2 w-3/4 rounded-full bg-ink/80" />
            <div className="h-1.5 w-full rounded-full bg-ink-muted/40" />
            <div className="h-1.5 w-5/6 rounded-full bg-ink-muted/30" />
            <div className="mt-auto h-4 w-10 rounded-full bg-accent" />
          </div>
        </div>
      )}
    </div>
  );
}

function resolvePreviewTheme(
  option: ThemePreference,
  resolved: ResolvedTheme,
): ResolvedTheme {
  if (option === "system") return resolved;
  if (option === "blush" || option === "ocean") return option;
  return option;
}

export function AppearanceSettings({
  className,
  compact = false,
  hideHeader = false,
}: {
  className?: string;
  /** Denser theme picker for settings section panels. */
  compact?: boolean;
  /** Parent page already shows the section title. */
  hideHeader?: boolean;
}) {
  const { preference, resolved, setPreference } = useTheme();
  const groupRef = useRef<HTMLDivElement>(null);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent, index: number) => {
      const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"];
      if (!keys.includes(e.key)) return;
      e.preventDefault();
      const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
      const next = (index + delta + THEME_OPTIONS.length) % THEME_OPTIONS.length;
      setPreference(THEME_OPTIONS[next].value);
      const buttons = groupRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="radio"]',
      );
      buttons?.[next]?.focus();
    },
    [setPreference],
  );

  return (
    <section
      className={cn(compact ? "space-y-4" : "space-y-6", className)}
      aria-labelledby={hideHeader ? undefined : "appearance-heading"}
      aria-label={hideHeader ? "Appearance" : undefined}
    >
      {!hideHeader && (
        <div>
          <h2 id="appearance-heading" className="font-display text-xl text-ink">
            Appearance
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            {compact
              ? "Pick a look for VideoMatch on this device."
              : "Choose how VideoMatch looks. System follows your device; other themes stay fixed until you change them."}
          </p>
          <p className="mt-2 text-xs text-ink-muted">
            Active now:{" "}
            <span className="font-medium text-ink">{formatResolvedLabel(resolved)}</span>
            {preference === "system" ? " (from system)" : ""}
          </p>
        </div>
      )}

      {hideHeader && (
        <p className="text-xs text-ink-muted">
          Active now:{" "}
          <span className="font-medium text-ink">{formatResolvedLabel(resolved)}</span>
          {preference === "system" ? " (from system)" : ""}
        </p>
      )}

      <div
        ref={groupRef}
        role="radiogroup"
        aria-label="Color theme"
        className={cn(
          "grid gap-3",
          compact
            ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
            : "gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5",
        )}
      >
        {THEME_OPTIONS.map((option, index) => {
          const Icon = icons[option.value];
          const selected = preference === option.value;
          const previewTheme = resolvePreviewTheme(option.value, resolved);

          return (
            <motion.button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setPreference(option.value)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={cn(
                "relative flex flex-col rounded-2xl border text-left transition-[border-color,box-shadow,background-color] duration-300 ease-[var(--ease-premium)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
                compact ? "p-3" : "p-4",
                selected
                  ? "border-accent bg-surface shadow-[var(--shadow-lift)]"
                  : "border-accent-soft/80 bg-surface/60 hover:border-accent-soft hover:bg-surface/90",
              )}
              whileTap={{ scale: 0.99 }}
            >
              {selected && (
                <motion.span
                  layoutId="theme-active-ring"
                  className="absolute inset-0 rounded-2xl ring-1 ring-accent/40"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}

              <div className="relative flex items-start justify-between gap-2">
                <span
                  className={cn(
                    "flex items-center justify-center rounded-xl transition-colors duration-300",
                    compact ? "h-8 w-8" : "h-10 w-10",
                    selected ? "bg-accent/20 text-accent" : "bg-accent-soft/50 text-ink-muted",
                  )}
                >
                  <Icon size={compact ? 16 : 20} strokeWidth={1.5} aria-hidden />
                </span>
                {selected && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[var(--accent-fg,#1a1614)] sm:h-6 sm:w-6">
                    <Check size={compact ? 12 : 14} strokeWidth={2.5} aria-hidden />
                  </span>
                )}
              </div>

              <span className={cn("relative font-medium text-ink", compact ? "mt-2 text-sm" : "mt-3")}>
                {option.label}
              </span>
              {!compact && (
                <span className="relative mt-1 text-xs leading-relaxed text-ink-muted">
                  {option.description}
                </span>
              )}

              {!compact && <ThemePreview preview={previewTheme} />}
              {compact && (
                <div
                  data-theme={previewTheme}
                  className="pointer-events-none relative mt-2 h-2 overflow-hidden rounded-full"
                  aria-hidden
                >
                  <div className="flex h-full">
                    <span className="flex-1 bg-canvas" />
                    <span className="flex-1 bg-surface" />
                    <span className="flex-1 bg-accent" />
                    <span className="flex-1 bg-ink/70" />
                  </div>
                </div>
              )}
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
