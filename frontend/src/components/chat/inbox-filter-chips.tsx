"use client";

import { cn } from "@/lib/utils";

export type InboxFilter = "all" | "pinned" | "unread" | "your_turn" | "closed";

const FILTERS: { id: InboxFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pinned", label: "Pinned" },
  { id: "unread", label: "Unread" },
  { id: "your_turn", label: "Your turn" },
  { id: "closed", label: "Closed" },
];

export function InboxFilterChips({
  active,
  counts,
  onChange,
}: {
  active: InboxFilter;
  counts: Partial<Record<InboxFilter, number>>;
  onChange: (filter: InboxFilter) => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter conversations">
      {FILTERS.map((filter) => {
        const count = counts[filter.id];
        const label =
          count != null && count > 0 && filter.id !== "all"
            ? `${filter.label} · ${count}`
            : filter.label;

        return (
          <button
            key={filter.id}
            type="button"
            role="tab"
            aria-selected={active === filter.id}
            onClick={() => onChange(filter.id)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium transition-colors",
              active === filter.id
                ? "bg-accent text-ink"
                : "bg-accent-soft/50 text-ink-muted hover:bg-accent-soft hover:text-ink",
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
