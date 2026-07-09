import { cn } from "@/lib/utils";
import type { CompletionSection } from "@/lib/api";

export function TapestryProgress({
  percent,
  sections,
}: {
  percent: number;
  sections: Record<string, CompletionSection>;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-accent">
            Identity tapestry
          </p>
          <p className="font-display mt-1 text-2xl text-ink">{percent}% complete</p>
        </div>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-progress-track">
        <div
          className="h-full rounded-full bg-progress-fill transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ul className="grid grid-cols-2 gap-1.5 sm:gap-2">
        {Object.entries(sections).map(([key, section]) => (
          <li
            key={key}
            className={cn(
              "flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs sm:gap-2 sm:px-3 sm:py-2 sm:text-sm",
              section.complete
                ? "bg-muted-fill text-ink"
                : "bg-input text-ink-muted",
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                section.complete ? "bg-rose" : "bg-accent-soft",
              )}
            />
            {section.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
