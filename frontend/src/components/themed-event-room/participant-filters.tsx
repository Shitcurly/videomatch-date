"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { DrawerPanel } from "@/components/chat/drawer-panel";
import { api, type ThemedEventRoomParticipant } from "@/lib/api";
import {
  EMPTY_TRAIT_FILTERS,
  hasActiveTraitFilters,
  THEMED_EVENT_TRAIT_FILTER_OPTIONS,
  type InterestFilter,
  type ThemedEventParticipantFilterState,
  type TraitFilters,
} from "@/lib/themed-event-room-filters";
import { useMediaQuery } from "@/hooks/use-media-query";

const fieldClass =
  "h-10 w-full rounded-xl border border-accent-soft/60 bg-input px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/40";

function TraitSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="block text-xs">
      <span className="mb-1.5 block font-medium text-ink-muted">{label}</span>
      <Select
        size="sm"
        value={value}
        onChange={onChange}
        aria-label={label}
        options={[{ value: "", label: "Any" }, ...options]}
        placeholder="Any"
      />
    </div>
  );
}

function TraitText({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  inputMode?: "none" | "text" | "tel" | "url" | "email" | "numeric" | "decimal" | "search";
  autoComplete?: string;
}) {
  return (
    <label className="block text-xs">
      <span className="mb-1.5 block font-medium text-ink-muted">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        inputMode={inputMode}
        autoComplete={autoComplete}
        className={fieldClass}
      />
    </label>
  );
}

export function ParticipantFilters({
  participants,
  state,
  onChange,
  resultCount,
}: {
  participants: ThemedEventRoomParticipant[];
  state: ThemedEventParticipantFilterState;
  onChange: (next: ThemedEventParticipantFilterState) => void;
  resultCount: number;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [timezones, setTimezones] = useState<
    Array<{ iana: string; label: string; offset: string }>
  >([]);

  useEffect(() => {
    api
      .getTimezones()
      .then((res) => setTimezones(res.data))
      .catch(() => setTimezones([]));
  }, []);

  const timezoneOptions = useMemo(() => {
    const fromParticipants = participants
      .map((p) => p.timezone)
      .filter((tz): tz is string => Boolean(tz));
    const fromRef = timezones.map((t) => t.iana);
    const ianas = Array.from(new Set([...fromRef, ...fromParticipants])).sort();
    return ianas.map((iana) => {
      const ref = timezones.find((t) => t.iana === iana);
      return {
        value: iana,
        label: ref ? `${ref.label} (${ref.offset})` : iana.replace(/_/g, " "),
      };
    });
  }, [participants, timezones]);

  function setInterest(interest: InterestFilter) {
    onChange({ ...state, interest });
  }

  function setQuery(query: string) {
    onChange({ ...state, query });
  }

  function setTrait<K extends keyof TraitFilters>(key: K, value: TraitFilters[K]) {
    onChange({ ...state, traits: { ...state.traits, [key]: value } });
  }

  function clearTraits() {
    onChange({ ...state, traits: { ...EMPTY_TRAIT_FILTERS } });
  }

  function toggleFilters() {
    setFiltersOpen((open) => !open);
  }

  const traitsActive = hasActiveTraitFilters(state.traits);
  const activeTraitCount = Object.values(state.traits).filter(Boolean).length;
  const opts = THEMED_EVENT_TRAIT_FILTER_OPTIONS;

  function traitGrid(className: string) {
    return (
      <div className={className}>
        <TraitSelect
          label="Religion"
          value={state.traits.religion}
          options={opts.religion}
          onChange={(v) => setTrait("religion", v)}
        />
        <TraitSelect
          label="Body type"
          value={state.traits.body_type}
          options={opts.body_type}
          onChange={(v) => setTrait("body_type", v)}
        />
        <TraitSelect
          label="Height"
          value={state.traits.height}
          options={opts.height}
          onChange={(v) => setTrait("height", v)}
        />
        <TraitSelect
          label="Hair color"
          value={state.traits.hair_color}
          options={opts.hair_color}
          onChange={(v) => setTrait("hair_color", v)}
        />
        <TraitSelect
          label="Eye color"
          value={state.traits.eye_color}
          options={opts.eye_color}
          onChange={(v) => setTrait("eye_color", v)}
        />
        <TraitSelect
          label="Ethnicity"
          value={state.traits.ethnicity_slug}
          options={opts.ethnicity_slug}
          onChange={(v) => setTrait("ethnicity_slug", v)}
        />
        <TraitSelect
          label="Gender"
          value={state.traits.gender}
          options={opts.gender}
          onChange={(v) => setTrait("gender", v)}
        />
        <TraitSelect
          label="Looking for"
          value={state.traits.looking_for}
          options={opts.looking_for}
          onChange={(v) => setTrait("looking_for", v)}
        />
        <TraitSelect
          label="Education"
          value={state.traits.education}
          options={opts.education}
          onChange={(v) => setTrait("education", v)}
        />
        <TraitSelect
          label="Timezone"
          value={state.traits.timezone}
          options={timezoneOptions}
          onChange={(v) => setTrait("timezone", v)}
        />
        <TraitSelect
          label="State"
          value={state.traits.state}
          options={opts.state}
          onChange={(v) => setTrait("state", v)}
        />
        <TraitText
          label="City"
          value={state.traits.city}
          onChange={(v) => setTrait("city", v)}
          placeholder="Any city"
          autoComplete="address-level2"
        />
        <TraitText
          label="Zip code"
          value={state.traits.postal_code}
          onChange={(v) => setTrait("postal_code", v)}
          placeholder="Any zip"
          inputMode="numeric"
          autoComplete="postal-code"
        />
      </div>
    );
  }

  return (
    <>
      <div className="mt-3 space-y-3 rounded-2xl border border-accent-soft/50 bg-surface/60 p-3 sm:mt-4 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              value={state.query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or traits"
              className="h-10 w-full rounded-xl border border-accent-soft/60 bg-input pl-9 pr-9 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            />
            {state.query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-muted hover:text-ink"
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            ) : null}
          </div>

          <Button
            type="button"
            size="sm"
            variant={traitsActive || filtersOpen ? "primary" : "secondary"}
            className="h-10 shrink-0 gap-1.5 px-3"
            aria-expanded={filtersOpen}
            onClick={toggleFilters}
          >
            <SlidersHorizontal size={15} />
            Filters{activeTraitCount ? ` · ${activeTraitCount}` : ""}
          </Button>
        </div>

        <div className="scrollbar-none flex gap-2 overflow-x-auto">
          {(["all", "interested", "mutual"] as const).map((key) => (
            <Button
              key={key}
              size="sm"
              className="shrink-0"
              variant={state.interest === key ? "primary" : "secondary"}
              onClick={() => setInterest(key)}
            >
              {key === "all" ? "All" : key === "interested" ? "Interested" : "Mutual"}
            </Button>
          ))}
        </div>

        {isDesktop && filtersOpen && (
          <div className="border-t border-accent-soft/40 pt-3">
            <p className="mb-3 text-xs text-ink-muted">
              Narrow who you see. Leave any field on Any to keep it open.
            </p>
            {traitGrid("grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4")}
            <div className="mt-3 flex justify-end gap-2">
              {traitsActive && (
                <Button type="button" size="sm" variant="ghost" onClick={clearTraits}>
                  Clear filters
                </Button>
              )}
              <Button type="button" size="sm" variant="secondary" onClick={() => setFiltersOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <p className="text-xs text-ink-muted">
            Showing {resultCount} of {participants.length}
            {participants.length > 0 ? " · tap someone to open their profile" : ""}
          </p>
          {traitsActive && !filtersOpen && (
            <button
              type="button"
              onClick={clearTraits}
              className="text-xs font-medium text-accent hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {!isDesktop && (
        <DrawerPanel
          open={filtersOpen}
          title="Filter participants"
          onClose={() => setFiltersOpen(false)}
        >
          <p className="mb-4 text-sm text-ink-muted">
            Narrow who you see. Leave any field on Any to keep it open.
          </p>
          {traitGrid("grid grid-cols-2 gap-x-3 gap-y-4")}
          <div className="sticky bottom-0 mt-5 flex gap-2 border-t border-accent-soft/50 bg-surface/95 pt-3 backdrop-blur">
            {traitsActive && (
              <Button type="button" variant="secondary" className="flex-1" onClick={clearTraits}>
                Reset
              </Button>
            )}
            <Button type="button" className="flex-1" onClick={() => setFiltersOpen(false)}>
              Show {resultCount}
            </Button>
          </div>
        </DrawerPanel>
      )}
    </>
  );
}
