export type SelectOption = { value: string; label: string };

const placeholder: SelectOption = { value: "", label: "Select…" };

function withPlaceholder(options: SelectOption[]): SelectOption[] {
  return [placeholder, ...options];
}

/** US-style heights for appearance section */
function buildHeightOptions(): SelectOption[] {
  const heights: SelectOption[] = [];
  for (let ft = 4; ft <= 6; ft++) {
    const minIn = ft === 4 ? 10 : 0;
    const maxIn = ft === 6 ? 8 : 11;
    for (let inch = minIn; inch <= maxIn; inch++) {
      const label = `${ft}'${inch}"`;
      heights.push({ value: label, label });
    }
  }
  return withPlaceholder(heights);
}

export const HEIGHT_OPTIONS = buildHeightOptions();

export const WEIGHT_OPTIONS = withPlaceholder(
  [
    "Under 120 lbs",
    "120–140 lbs",
    "140–160 lbs",
    "160–180 lbs",
    "180–200 lbs",
    "200–220 lbs",
    "220+ lbs",
  ].map((label) => ({ value: label, label })),
);

export const BODY_TYPE_OPTIONS = withPlaceholder([
  { value: "slim", label: "Slim" },
  { value: "athletic", label: "Athletic" },
  { value: "average", label: "Average" },
  { value: "curvy", label: "Curvy" },
  { value: "muscular", label: "Muscular" },
  { value: "plus-size", label: "Plus size" },
  { value: "other", label: "Other" },
]);

export const HAIR_COLOR_OPTIONS = withPlaceholder([
  { value: "black", label: "Black" },
  { value: "brown", label: "Brown" },
  { value: "blonde", label: "Blonde" },
  { value: "red", label: "Red" },
  { value: "gray", label: "Gray / silver" },
  { value: "other", label: "Other" },
]);

export const EYE_COLOR_OPTIONS = withPlaceholder([
  { value: "brown", label: "Brown" },
  { value: "blue", label: "Blue" },
  { value: "green", label: "Green" },
  { value: "hazel", label: "Hazel" },
  { value: "gray", label: "Gray" },
  { value: "other", label: "Other" },
]);

export const EDUCATION_OPTIONS = withPlaceholder([
  { value: "high-school", label: "High school" },
  { value: "some-college", label: "Some college" },
  { value: "associates", label: "Associate degree" },
  { value: "bachelors", label: "Bachelor's degree" },
  { value: "masters", label: "Master's degree" },
  { value: "doctorate", label: "Doctorate / professional" },
  { value: "trade", label: "Trade / vocational" },
  { value: "other", label: "Other" },
]);

export const RELIGION_OPTIONS = withPlaceholder([
  { value: "christian", label: "Christian" },
  { value: "jewish", label: "Jewish" },
  { value: "muslim", label: "Muslim" },
  { value: "hindu", label: "Hindu" },
  { value: "buddhist", label: "Buddhist" },
  { value: "spiritual", label: "Spiritual" },
  { value: "agnostic", label: "Agnostic" },
  { value: "atheist", label: "Atheist" },
  { value: "other", label: "Other" },
  { value: "prefer-not-to-say", label: "Prefer not to say" },
]);

export const POLITICAL_VIEWS_OPTIONS = withPlaceholder([
  { value: "liberal", label: "Liberal" },
  { value: "moderate", label: "Moderate" },
  { value: "conservative", label: "Conservative" },
  { value: "apolitical", label: "Apolitical" },
  { value: "other", label: "Other" },
  { value: "prefer-not-to-say", label: "Prefer not to say" },
]);

export const SOCIAL_LEVEL_OPTIONS = withPlaceholder([
  { value: "very-social", label: "Very social" },
  { value: "social", label: "Social" },
  { value: "balanced", label: "Balanced" },
  { value: "introverted", label: "Introverted" },
  { value: "very-introverted", label: "Very introverted" },
]);

export const LOOKING_FOR_OPTIONS = withPlaceholder([
  { value: "long-term", label: "Long-term relationship" },
  { value: "marriage", label: "Marriage" },
  { value: "casual", label: "Casual dating" },
  { value: "friendship-first", label: "Friendship first" },
  { value: "not-sure", label: "Not sure yet" },
]);

export const YES_NO_SOMETIMES_OPTIONS = withPlaceholder([
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "sometimes", label: "Sometimes" },
  { value: "prefer-not-to-say", label: "Prefer not to say" },
]);

export const DRINK_OPTIONS = withPlaceholder([
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "socially", label: "Socially" },
  { value: "prefer-not-to-say", label: "Prefer not to say" },
]);

/** Keep saved values visible when migrating from free-text to selects. */
export function optionsWithCurrentValue(
  options: SelectOption[],
  current?: string | null,
): SelectOption[] {
  const value = current?.trim();
  if (!value || options.some((o) => o.value === value)) return options;
  return [{ value, label: `${value} (saved)` }, ...options];
}

export const GENDER_OPTIONS = withPlaceholder([
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "non-binary", label: "Non-binary" },
  { value: "other", label: "Other" },
  { value: "prefer-not-to-say", label: "Prefer not to say" },
]);

/** Ethnicity slugs (registration + themed event filters). */
export const ETHNICITY_OPTIONS: SelectOption[] = [
  { value: "asian", label: "Asian" },
  { value: "black", label: "Black / African American" },
  { value: "hispanic", label: "Hispanic / Latino" },
  { value: "middle-eastern", label: "Middle Eastern" },
  { value: "native-american", label: "Native American" },
  { value: "pacific-islander", label: "Pacific Islander" },
  { value: "white", label: "White" },
  { value: "mixed", label: "Mixed / Multiracial" },
  { value: "other", label: "Other" },
  { value: "prefer-not-to-say", label: "Prefer not to say" },
];

/** All selectable values for filter dropdowns (excludes empty placeholder). */
export function filterDropdownOptions(options: SelectOption[]): SelectOption[] {
  return options.filter((o) => o.value !== "");
}
