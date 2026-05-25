const FIELD_LABELS: Record<string, string> = {
  avatar: "Profile photo",
  headline: "Headline",
  bio: "Bio",
  birth_date: "Birth date",
  gender: "Gender",
  height: "Height",
  weight: "Weight",
  body_type: "Body type",
  hair_color: "Hair color",
  eye_color: "Eye color",
  education: "Education",
  religion: "Religion",
  political_views: "Political views",
  social_level: "How social are you?",
  looking_for: "What are you looking for?",
  smoke: "Do you smoke?",
  drink: "Do you drink?",
  strengths: "Your strengths",
};

export function normalizeFieldKey(key: string): string {
  return key.replace(/^data\./, "");
}

export function fieldLabel(key: string): string {
  const normalized = normalizeFieldKey(key);
  return FIELD_LABELS[normalized] ?? normalized.replace(/_/g, " ");
}

/** One message per form field for inline display. */
export function flattenValidationErrors(
  errors?: Record<string, string[]>,
): Record<string, string> {
  if (!errors) return {};

  const out: Record<string, string> = {};
  for (const [key, messages] of Object.entries(errors)) {
    const field = normalizeFieldKey(key);
    if (messages?.[0]) out[field] = messages[0];
  }
  return out;
}

/** Human-readable summary for the error banner. */
export function formatValidationSummary(
  errors?: Record<string, string[]>,
): string | null {
  if (!errors || Object.keys(errors).length === 0) return null;

  return Object.entries(errors)
    .map(([key, messages]) => `${fieldLabel(key)}: ${messages.join(", ")}`)
    .join(" · ");
}
