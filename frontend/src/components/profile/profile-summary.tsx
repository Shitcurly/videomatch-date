"use client";

import { useCallback, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import type { ProfileData, ProfileSectionKey } from "@/lib/api";
import { displaySelectValue } from "@/lib/profile-display";
import type { SelectOption } from "@/lib/profile-field-options";
import {
  BODY_TYPE_OPTIONS,
  DRINK_OPTIONS,
  EDUCATION_OPTIONS,
  EYE_COLOR_OPTIONS,
  GENDER_OPTIONS,
  HAIR_COLOR_OPTIONS,
  HEIGHT_OPTIONS,
  LOOKING_FOR_OPTIONS,
  POLITICAL_VIEWS_OPTIONS,
  RELIGION_OPTIONS,
  SOCIAL_LEVEL_OPTIONS,
  WEIGHT_OPTIONS,
  YES_NO_SOMETIMES_OPTIONS,
} from "@/lib/profile-field-options";
import { mediaUrl } from "@/lib/media-url";
import { cn } from "@/lib/utils";

type SummaryRow = {
  label: string;
  value: string;
  wide?: boolean;
};

type SummarySection = {
  id: string;
  title: string;
  rows: SummaryRow[];
};

const SECTION_META: Record<
  ProfileSectionKey,
  { title: string; fields: { label: string; key: string; options?: SelectOption[] }[] }
> = {
  appearance: {
    title: "Appearance",
    fields: [
      { label: "Height", key: "height", options: HEIGHT_OPTIONS },
      { label: "Weight", key: "weight", options: WEIGHT_OPTIONS },
      { label: "Body type", key: "body_type", options: BODY_TYPE_OPTIONS },
      { label: "Hair", key: "hair_color", options: HAIR_COLOR_OPTIONS },
      { label: "Eyes", key: "eye_color", options: EYE_COLOR_OPTIONS },
    ],
  },
  education: {
    title: "Education & beliefs",
    fields: [
      { label: "Education", key: "education", options: EDUCATION_OPTIONS },
      { label: "Religion", key: "religion", options: RELIGION_OPTIONS },
      {
        label: "Political views",
        key: "political_views",
        options: POLITICAL_VIEWS_OPTIONS,
      },
    ],
  },
  personality: {
    title: "Lifestyle",
    fields: [
      { label: "Social level", key: "social_level", options: SOCIAL_LEVEL_OPTIONS },
      { label: "Looking for", key: "looking_for", options: LOOKING_FOR_OPTIONS },
      { label: "Smoking", key: "smoke", options: YES_NO_SOMETIMES_OPTIONS },
      { label: "Drinking", key: "drink", options: DRINK_OPTIONS },
    ],
  },
  skills: {
    title: "Strengths",
    fields: [{ label: "Strengths", key: "strengths" }],
  },
};

function buildSections(data: ProfileData): SummarySection[] {
  const p = data.profile;
  if (!p) return [];

  const sections: SummarySection[] = [];

  const basics: SummaryRow[] = [];
  if (p.bio?.trim()) {
    basics.push({ label: "Bio", value: p.bio.trim(), wide: true });
  }
  if (p.birth_date) {
    basics.push({ label: "Birth date", value: p.birth_date });
  }
  if (p.age != null) {
    basics.push({ label: "Age", value: String(p.age) });
  }
  const gender = displaySelectValue(p.gender, GENDER_OPTIONS);
  if (gender) {
    basics.push({ label: "Gender", value: gender });
  }
  if (basics.length > 0) {
    sections.push({ id: "basics", title: "Basics", rows: basics });
  }

  for (const key of Object.keys(SECTION_META) as ProfileSectionKey[]) {
    const meta = SECTION_META[key];
    const sectionData = p[key] ?? {};
    const rows: SummaryRow[] = [];

    for (const field of meta.fields) {
      const raw = sectionData[field.key];
      const value =
        field.options != null
          ? displaySelectValue(raw, field.options)
          : raw?.trim() || null;
      if (value) {
        rows.push({
          label: field.label,
          value,
          wide: field.key === "strengths",
        });
      }
    }

    if (rows.length > 0) {
      sections.push({ id: key, title: meta.title, rows });
    }
  }

  return sections;
}

function SummaryTile({ label, value, wide }: SummaryRow) {
  return (
    <div
      className={cn(
        "rounded-lg border border-accent-soft/40 bg-surface/30 px-2.5 py-2 sm:rounded-xl sm:px-3 sm:py-2.5",
        wide && "col-span-2 sm:col-span-3 lg:col-span-4",
      )}
    >
      <dt className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
        {label}
      </dt>
      <dd
        className={cn(
          "mt-0.5 text-sm font-medium leading-snug text-ink",
          wide ? "whitespace-pre-wrap" : "line-clamp-2",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function SummarySectionBlock({
  section,
  open,
  onToggle,
}: {
  section: SummarySection;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <section className="border-t border-accent-soft/40">
      <button
        type="button"
        className="flex w-full items-center gap-2 py-2.5 text-left sm:gap-3 sm:py-3"
        onClick={onToggle}
        aria-expanded={open}
      >
        <span className="min-w-0 flex-1 text-sm font-medium text-ink sm:text-base">
          {section.title}
        </span>
        <span className="shrink-0 rounded-full bg-accent-soft/45 px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
          {section.rows.length}
        </span>
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-ink-muted transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {open && (
        <dl className="grid grid-cols-2 gap-1.5 pb-3 sm:grid-cols-3 sm:gap-2 sm:pb-4 lg:grid-cols-4 lg:gap-3">
          {section.rows.map((row) => (
            <SummaryTile key={`${section.id}-${row.label}`} {...row} />
          ))}
        </dl>
      )}
    </section>
  );
}

export function ProfileSummary({
  data,
  onEditBasics,
}: {
  data: ProfileData;
  onEditBasics?: () => void;
}) {
  const sections = useMemo(() => buildSections(data), [data]);
  const avatar = mediaUrl(data.profile?.avatar_url ?? null);
  const headline = data.profile?.headline?.trim();
  const displayName = data.user.first_name?.trim() || data.user.name;
  const percent = data.completion.percent;
  const tapestrySections = data.completion.sections;
  const isComplete = percent >= 100;

  // Details (tapestry + field groups) collapse on mobile; always open on md+.
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [openIds, setOpenIds] = useState<Set<string> | null>(null);
  const [tapestryOpen, setTapestryOpen] = useState(false);

  const resolvedOpenIds = useMemo(() => {
    if (openIds) return openIds;
    return new Set(sections.map((s) => s.id));
  }, [openIds, sections]);

  const toggleSection = useCallback(
    (id: string) => {
      setOpenIds((prev) => {
        const base = prev ?? new Set(sections.map((s) => s.id));
        const next = new Set(base);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [sections],
  );

  const expandAll = useCallback(() => {
    setOpenIds(new Set(sections.map((s) => s.id)));
  }, [sections]);

  const collapseAll = useCallback(() => {
    setOpenIds(new Set());
  }, []);

  if (sections.length === 0 && !avatar && !headline) {
    return null;
  }

  const metaChips: string[] = [];
  if (data.profile?.age != null) metaChips.push(String(data.profile.age));
  const genderLabel = displaySelectValue(data.profile?.gender, GENDER_OPTIONS);
  if (genderLabel) metaChips.push(genderLabel);

  const allOpen =
    sections.length > 0 && sections.every((s) => resolvedOpenIds.has(s.id));
  const incompleteCount = Object.values(tapestrySections).filter(
    (s) => !s.complete,
  ).length;
  const fieldCount = sections.reduce((sum, s) => sum + s.rows.length, 0);

  return (
    <GlassPanel className="mb-4 shrink-0 overflow-hidden p-0 sm:mb-5">
      {/* Single identity header — one avatar only */}
      <div className="px-4 py-4 sm:px-5 sm:py-5">
        <div className="flex items-start gap-3 sm:gap-4">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-accent-soft sm:h-16 sm:w-16"
            />
          ) : (
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent-soft/60 text-lg font-medium text-ink-muted sm:h-16 sm:w-16"
              aria-hidden
            >
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-display text-lg leading-tight text-ink sm:text-xl">
                  {headline || displayName}
                </p>
                {headline ? (
                  <p className="mt-0.5 truncate text-sm text-ink-muted">
                    {displayName}
                    {fieldCount > 0 ? ` · ${fieldCount} fields` : ""}
                  </p>
                ) : (
                  fieldCount > 0 && (
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {fieldCount} fields saved
                    </p>
                  )
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-semibold",
                    isComplete
                      ? "bg-progress-fill/20 text-progress-fill"
                      : "bg-accent-soft/55 text-ink",
                  )}
                >
                  {percent}%
                </span>
                <button
                  type="button"
                  className="rounded-full bg-accent-soft/55 px-2.5 py-1 text-xs font-medium text-ink transition hover:bg-accent-soft"
                  onClick={() => onEditBasics?.()}
                >
                  Edit
                </button>
              </div>
            </div>

            {metaChips.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {metaChips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full bg-accent-soft/45 px-2.5 py-0.5 text-xs font-medium text-ink"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-progress-track">
            <div
              className="h-full rounded-full bg-progress-fill transition-all duration-700"
              style={{ width: `${percent}%` }}
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completion"
            />
          </div>
        </div>

        {/* Mobile: toggle details without duplicating identity */}
        <button
          type="button"
          className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl py-1 text-left text-xs font-medium text-ink-muted md:hidden"
          onClick={() => setDetailsOpen((v) => !v)}
          aria-expanded={detailsOpen}
        >
          <span>{detailsOpen ? "Hide details" : "View details"}</span>
          <ChevronDown
            size={16}
            className={cn(
              "transition-transform duration-200",
              detailsOpen && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </div>

      {/* Details — no second avatar */}
      <div
        className={cn(
          "border-t border-accent-soft/40 px-4 pb-4 sm:px-5 sm:pb-5 md:block",
          !detailsOpen && "hidden md:block",
        )}
      >
        <div className="pt-3">
          <button
            type="button"
            className="flex w-full items-center gap-2 py-1 text-left"
            onClick={() => setTapestryOpen((v) => !v)}
            aria-expanded={tapestryOpen}
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider text-accent sm:text-xs">
              Identity tapestry
            </span>
            {!tapestryOpen && incompleteCount > 0 && (
              <span className="rounded-full bg-input px-1.5 py-0.5 text-[10px] text-ink-muted">
                {incompleteCount} left
              </span>
            )}
            {isComplete && !tapestryOpen && (
              <span className="text-[10px] text-ink-muted">Complete</span>
            )}
            <ChevronDown
              size={14}
              className={cn(
                "ml-auto shrink-0 text-ink-muted transition-transform",
                tapestryOpen && "rotate-180",
              )}
              aria-hidden
            />
          </button>

          {tapestryOpen && (
            <ul className="mt-2 flex gap-1.5 overflow-x-auto pb-1 scrollbar-none sm:grid sm:grid-cols-2 sm:gap-2 sm:overflow-visible sm:pb-0 lg:grid-cols-3">
              {Object.entries(tapestrySections).map(([key, section]) => (
                <li
                  key={key}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] sm:shrink sm:rounded-xl sm:px-2.5 sm:text-xs",
                    section.complete
                      ? "bg-muted-fill text-ink"
                      : "bg-input text-ink-muted",
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      section.complete ? "bg-rose" : "bg-accent-soft",
                    )}
                  />
                  <span className="whitespace-nowrap sm:whitespace-normal">
                    {section.label}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {sections.length > 0 && (
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-accent-soft/40 pt-3">
            <p className="text-xs text-ink-muted sm:text-sm">Saved details</p>
            {sections.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  if (allOpen) collapseAll();
                  else expandAll();
                }}
                className="rounded-full px-2 py-1 text-xs font-medium text-ink-muted hover:bg-accent-soft/40 hover:text-ink"
              >
                {allOpen ? "Collapse" : "Show all"}
              </button>
            )}
          </div>
        )}

        {sections.length > 0 ? (
          <div>
            {sections.map((section) => (
              <SummarySectionBlock
                key={section.id}
                section={section}
                open={resolvedOpenIds.has(section.id)}
                onToggle={() => toggleSection(section.id)}
              />
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">
            No details yet.{" "}
            <button
              type="button"
              className="font-medium text-accent hover:underline"
              onClick={() => onEditBasics?.()}
            >
              Start with basics
            </button>
          </p>
        )}
      </div>
    </GlassPanel>
  );
}
