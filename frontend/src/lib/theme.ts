export type ThemePreference = "system" | "light" | "dark" | "blush" | "ocean";
export type ResolvedTheme = "light" | "dark" | "blush" | "ocean";

export const THEME_STORAGE_KEY = "videomatch-theme";

/** User-facing palette for the Blush theme */
export const BLUSH_PALETTE = {
  50: "#ffe5ec",
  100: "#ffc2d1",
  200: "#ffb3c6",
  300: "#ff8fab",
  400: "#fb6f92",
} as const;

/** User-facing palette for the Ocean theme */
export const OCEAN_PALETTE = {
  50: "#caf0f8",
  100: "#ade8f4",
  200: "#90e0ef",
  300: "#48cae4",
  400: "#00b4d8",
  500: "#0096c7",
  600: "#0077b6",
  700: "#023e8a",
} as const;

export const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  description: string;
}[] = [
  {
    value: "system",
    label: "System",
    description: "Matches your device light or dark mode automatically.",
  },
  {
    value: "light",
    label: "Light",
    description: "Bright ivory surfaces optimized for daytime readability.",
  },
  {
    value: "dark",
    label: "Dark",
    description: "Soft charcoal palette with refined contrast for evening use.",
  },
  {
    value: "blush",
    label: "Blush",
    description: "Soft rose palette — warm, romantic, and easy on the eyes.",
  },
  {
    value: "ocean",
    label: "Ocean",
    description: "Cool cyan and deep blue — calm, crisp, and refreshing.",
  },
];

const STORED_PREFERENCES: ThemePreference[] = [
  "system",
  "light",
  "dark",
  "blush",
  "ocean",
];

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === "blush") return "blush";
  if (preference === "ocean") return "ocean";
  if (preference === "light" || preference === "dark") return preference;
  return getSystemTheme();
}

export function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored && STORED_PREFERENCES.includes(stored as ThemePreference)) {
      return stored as ThemePreference;
    }
  } catch {
    /* private browsing */
  }
  return "system";
}

export function persistPreference(preference: ThemePreference): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    /* ignore */
  }
}

/** Inline script run before paint — must stay in sync with resolveTheme(). */
export function getThemeInitScript(): string {
  return `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var s=localStorage.getItem(k);var d=window.matchMedia("(prefers-color-scheme: dark)").matches;var t=s==="light"?"light":s==="dark"?"dark":s==="blush"?"blush":s==="ocean"?"ocean":d?"dark":"light";var el=document.documentElement;el.setAttribute("data-theme",t);el.style.colorScheme=t==="dark"?"dark":"light";}catch(e){}})();`;
}

export function applyThemeToDocument(resolved: ResolvedTheme): void {
  const el = document.documentElement;
  el.setAttribute("data-theme", resolved);
  el.style.colorScheme = resolved === "dark" ? "dark" : "light";
}

const RESOLVED_LABELS: Record<ResolvedTheme, string> = {
  light: "Light",
  dark: "Dark",
  blush: "Blush",
  ocean: "Ocean",
};

export function formatResolvedLabel(resolved: ResolvedTheme): string {
  return RESOLVED_LABELS[resolved];
}
