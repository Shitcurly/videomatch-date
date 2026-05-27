"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import type { SalonRoomParticipant } from "@/lib/api";
import {
  EMPTY_TRAIT_FILTERS,
  hasActiveTraitFilters,
  SALON_TRAIT_FILTER_OPTIONS,
  type InterestFilter,
  type SalonParticipantFilterState,
  type TraitFilters,
} from "@/lib/salon-room-filters";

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
    <label className="block text-xs">
      <span className="mb-1 block font-medium text-ink-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-lg border border-accent-soft/60 bg-input px-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <option value="">Any</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ParticipantFilters({
  participants,
  state,
  onChange,
  resultCount,
}: {
  participants: SalonRoomParticipant[];
  state: SalonParticipantFilterState;
  onChange: (next: SalonParticipantFilterState) => void;
  resultCount: number;
}) {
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
  const opts = SALON_TRAIT_FILTER_OPTIONS;

  return (
    <GlassPanel className="mt-4 p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-ink">
        <SlidersHorizontal size={16} className="text-accent" />
        Find your match
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            value={state.query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, strengths, headline…"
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

        <div className="flex flex-wrap gap-2">
          {(["all", "interested", "mutual"] as const).map((key) => (
            <Button
              key={key}
              size="sm"
              variant={state.interest === key ? "primary" : "secondary"}
              onClick={() => setInterest(key)}
            >
              {key === "all" ? "All" : key === "interested" ? "Interested" : "Mutual"}
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-muted">
          Showing {resultCount} of {participants.length} · click someone to open their discover
          card
        </p>
        {traitsActive && (
          <Button type="button" size="sm" variant="ghost" onClick={clearTraits}>
            Clear trait filters
          </Button>
        )}
      </div>
    </GlassPanel>
  );
}
