"use client";

import { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { DrawerPanel } from "@/components/chat/drawer-panel";
import type { ThemedEventRoomParticipant } from "@/lib/api";
import {
  EMPTY_TRAIT_FILTERS,
  hasActiveTraitFilters,
  THEMED_EVENT_TRAIT_FILTER_OPTIONS,
  type InterestFilter,
  type ThemedEventParticipantFilterState,
  type TraitFilters,
} from "@/lib/themed-event-room-filters";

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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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

  const traitsActive = hasActiveTraitFilters(state.traits);
  const activeTraitCount = Object.values(state.traits).filter(Boolean).length;
  const opts = THEMED_EVENT_TRAIT_FILTER_OPTIONS;

  function searchField() {
    return (
      <div className="relative min-w-0 flex-1">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
        />
        <input
          value={state.query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search participants"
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
    );
  }

  function interestChips() {
    return (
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
    );
  }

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
      </div>
    );
  }

  return (
    <>
      <GlassPanel className="mt-3 space-y-3 p-3 md:hidden">
        <div className="flex items-center gap-2">
          {searchField()}
          <Button
            type="button"
            size="sm"
            variant={traitsActive ? "primary" : "secondary"}
            className="h-10 shrink-0 gap-1.5 px-3"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <SlidersHorizontal size={15} />
            Filters{activeTraitCount ? ` · ${activeTraitCount}` : ""}
          </Button>
        </div>
        {interestChips()}
        <p className="px-1 text-xs text-ink-muted">
          {resultCount} of {participants.length} people
        </p>
      </GlassPanel>

      <GlassPanel className="mt-4 hidden p-4 md:block">
        <div className="flex items-center gap-2 text-sm font-medium text-ink">
          <SlidersHorizontal size={16} className="text-accent" />
          Find your match
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          {searchField()}
          {interestChips()}
        </div>

        {traitGrid("mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3")}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink-muted">
            Showing {resultCount} of {participants.length} · select someone to view their profile
          </p>
          {traitsActive && (
            <Button type="button" size="sm" variant="ghost" onClick={clearTraits}>
              Clear trait filters
            </Button>
          )}
        </div>
      </GlassPanel>

      <DrawerPanel
        open={mobileFiltersOpen}
        title="Filter participants"
        onClose={() => setMobileFiltersOpen(false)}
      >
        {traitGrid("grid grid-cols-2 gap-x-3 gap-y-4")}
        <div className="sticky bottom-0 mt-5 flex gap-2 border-t border-accent-soft/50 bg-surface/95 pt-3 backdrop-blur">
          {traitsActive && (
            <Button type="button" variant="secondary" className="flex-1" onClick={clearTraits}>
              Reset
            </Button>
          )}
          <Button
            type="button"
            className="flex-1"
            onClick={() => setMobileFiltersOpen(false)}
          >
            Show {resultCount}
          </Button>
        </div>
      </DrawerPanel>
    </>
  );
}
