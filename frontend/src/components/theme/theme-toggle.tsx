"use client";

import { Droplets, Heart, Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/theme/theme-provider";
import type { ThemePreference } from "@/lib/theme";

const cycle: ThemePreference[] = ["system", "light", "dark", "blush", "ocean"];

const labels: Record<ThemePreference, string> = {
  system: "System theme",
  light: "Light theme",
  dark: "Dark theme",
  blush: "Blush theme",
  ocean: "Ocean theme",
};

const icons: Record<ThemePreference, typeof Sun> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
  blush: Heart,
  ocean: Droplets,
};

/** Compact control for headers — cycles system → light → dark → blush → ocean. */
export function ThemeToggle({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme();
  const Icon = icons[preference];

  function cycleTheme() {
    const i = cycle.indexOf(preference);
    setPreference(cycle[(i + 1) % cycle.length]);
  }

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full border border-accent-soft/80 bg-input text-ink-muted transition-all duration-300 hover:border-accent hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        className,
      )}
      aria-label={`${labels[preference]}. Click to change.`}
      title={labels[preference]}
    >
      <Icon size={18} strokeWidth={1.5} aria-hidden />
    </button>
  );
}
