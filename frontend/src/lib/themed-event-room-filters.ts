import type { ThemedEventRoomParticipant } from "@/lib/api";
import {
  BODY_TYPE_OPTIONS,
  EDUCATION_OPTIONS,
  ETHNICITY_OPTIONS,
  EYE_COLOR_OPTIONS,
  GENDER_OPTIONS,
  HAIR_COLOR_OPTIONS,
  HEIGHT_OPTIONS,
  LOOKING_FOR_OPTIONS,
  RELIGION_OPTIONS,
  filterDropdownOptions,
  type SelectOption,
} from "@/lib/profile-field-options";
import { US_STATES } from "@/lib/us-states";

export type InterestFilter = "all" | "interested" | "mutual";

export type TraitFilters = {
  religion: string;
  body_type: string;
  height: string;
  hair_color: string;
  eye_color: string;
  ethnicity_slug: string;
  gender: string;
  looking_for: string;
  education: string;
  timezone: string;
  state: string;
  city: string;
  postal_code: string;
};

export const EMPTY_TRAIT_FILTERS: TraitFilters = {
  religion: "",
  body_type: "",
  height: "",
  hair_color: "",
  eye_color: "",
  ethnicity_slug: "",
  gender: "",
  looking_for: "",
  education: "",
  timezone: "",
  state: "",
  city: "",
  postal_code: "",
};

export type ThemedEventParticipantFilterState = {
  query: string;
  interest: InterestFilter;
  traits: TraitFilters;
};

export function labelForTraitValue(options: SelectOption[], value: string): string {
  const hit = options.find((o) => o.value === value);
  return hit?.label ?? value;
}

export function ethnicityLabel(slug: string): string {
  return labelForTraitValue(ETHNICITY_OPTIONS, slug);
}

/** Static option lists for themed-event-room trait filter dropdowns. */
export const THEMED_EVENT_TRAIT_FILTER_OPTIONS = {
  religion: filterDropdownOptions(RELIGION_OPTIONS),
  body_type: filterDropdownOptions(BODY_TYPE_OPTIONS),
  height: filterDropdownOptions(HEIGHT_OPTIONS),
  hair_color: filterDropdownOptions(HAIR_COLOR_OPTIONS),
  eye_color: filterDropdownOptions(EYE_COLOR_OPTIONS),
  ethnicity_slug: ETHNICITY_OPTIONS,
  gender: filterDropdownOptions(GENDER_OPTIONS),
  looking_for: filterDropdownOptions(LOOKING_FOR_OPTIONS),
  education: filterDropdownOptions(EDUCATION_OPTIONS),
  state: US_STATES,
} as const satisfies Partial<Record<keyof TraitFilters, SelectOption[]>>;

function norm(value: string | undefined | null): string {
  return (value ?? "").trim().toLowerCase();
}

function traitMatch(actual: string | undefined | null, filterValue: string): boolean {
  if (!filterValue) return true;
  return norm(actual) === norm(filterValue);
}

function postalMatch(actual: string | undefined | null, filterValue: string): boolean {
  if (!filterValue) return true;
  const postal = norm(actual);
  const zipQ = filterValue.trim().toLowerCase();
  if (!postal) return false;
  return postal.startsWith(zipQ) || postal === zipQ;
}

function cityMatch(actual: string | undefined | null, filterValue: string): boolean {
  if (!filterValue.trim()) return true;
  return norm(actual).includes(filterValue.trim().toLowerCase());
}

function participantSearchText(p: ThemedEventRoomParticipant): string {
  return [
    p.first_name,
    p.headline,
    p.bio,
    p.skills?.strengths,
    p.education?.religion,
    p.education?.education,
    p.appearance?.body_type,
    p.appearance?.height,
    p.personality?.looking_for,
    p.ethnicity_slug ? ethnicityLabel(p.ethnicity_slug) : "",
    p.timezone,
    p.state,
    p.city,
    p.postal_code,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function filterThemedEventParticipants(
  participants: ThemedEventRoomParticipant[],
  state: ThemedEventParticipantFilterState,
): ThemedEventRoomParticipant[] {
  const q = state.query.trim().toLowerCase();

  return participants.filter((p) => {
    if (state.interest === "mutual" && !p.mutual) return false;
    if (state.interest === "interested" && !p.interested_in_you) return false;

    const t = state.traits;
    if (!traitMatch(p.education?.religion, t.religion)) return false;
    if (!traitMatch(p.education?.education, t.education)) return false;
    if (!traitMatch(p.appearance?.body_type, t.body_type)) return false;
    if (!traitMatch(p.appearance?.height, t.height)) return false;
    if (!traitMatch(p.appearance?.hair_color, t.hair_color)) return false;
    if (!traitMatch(p.appearance?.eye_color, t.eye_color)) return false;
    if (!traitMatch(p.ethnicity_slug, t.ethnicity_slug)) return false;
    if (!traitMatch(p.gender, t.gender)) return false;
    if (!traitMatch(p.personality?.looking_for, t.looking_for)) return false;
    if (!traitMatch(p.timezone, t.timezone)) return false;
    if (!traitMatch(p.state, t.state)) return false;
    if (!cityMatch(p.city, t.city)) return false;
    if (!postalMatch(p.postal_code, t.postal_code)) return false;

    if (q && !participantSearchText(p).includes(q)) return false;

    return true;
  });
}

export function hasActiveTraitFilters(traits: TraitFilters): boolean {
  return Object.values(traits).some(Boolean);
}
