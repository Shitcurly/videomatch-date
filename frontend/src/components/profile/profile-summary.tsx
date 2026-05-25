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

type SummaryRow = { label: string; value: string };

const SECTION_FIELDS: Record<
  ProfileSectionKey,
  { label: string; key: string; options?: SelectOption[] }[]
> = {
  appearance: [
    { label: "Height", key: "height", options: HEIGHT_OPTIONS },
    { label: "Weight", key: "weight", options: WEIGHT_OPTIONS },
    { label: "Body type", key: "body_type", options: BODY_TYPE_OPTIONS },
    { label: "Hair color", key: "hair_color", options: HAIR_COLOR_OPTIONS },
    { label: "Eye color", key: "eye_color", options: EYE_COLOR_OPTIONS },
  ],
  education: [
    { label: "Education", key: "education", options: EDUCATION_OPTIONS },
    { label: "Religion", key: "religion", options: RELIGION_OPTIONS },
    { label: "Political views", key: "political_views", options: POLITICAL_VIEWS_OPTIONS },
  ],
  personality: [
    { label: "Social level", key: "social_level", options: SOCIAL_LEVEL_OPTIONS },
    { label: "Looking for", key: "looking_for", options: LOOKING_FOR_OPTIONS },
    { label: "Smoking", key: "smoke", options: YES_NO_SOMETIMES_OPTIONS },
    { label: "Drinking", key: "drink", options: DRINK_OPTIONS },
  ],
  skills: [{ label: "Strengths", key: "strengths" }],
};

function rowsFromData(data: ProfileData): SummaryRow[] {
  const p = data.profile;
  if (!p) return [];

  const rows: SummaryRow[] = [];

  if (p.headline) rows.push({ label: "Headline", value: p.headline });
  if (p.bio) rows.push({ label: "Bio", value: p.bio });
  if (p.birth_date) rows.push({ label: "Birth date", value: p.birth_date });
  const gender = displaySelectValue(p.gender, GENDER_OPTIONS);
  if (gender) rows.push({ label: "Gender", value: gender });

  for (const section of Object.keys(SECTION_FIELDS) as ProfileSectionKey[]) {
    const sectionData = p[section] ?? {};
    for (const field of SECTION_FIELDS[section]) {
      const raw = sectionData[field.key];
      const value =
        field.options != null
          ? displaySelectValue(raw, field.options)
          : raw?.trim() || null;
      if (value) rows.push({ label: field.label, value });
    }
  }

  return rows;
}

export function ProfileSummary({ data }: { data: ProfileData }) {
  const rows = rowsFromData(data);
  const avatar = mediaUrl(data.profile?.avatar_url ?? null);

  if (rows.length === 0 && !avatar) {
    return null;
  }

  return (
    <GlassPanel className="mb-8 p-6 md:p-8">
      <h2 className="font-display text-xl text-ink">Your profile at a glance</h2>
      <p className="mt-1 text-sm text-ink-muted">
        Everything you have saved. Expand sections below to edit.
      </p>

      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
        {avatar && (
          <div className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={avatar}
              alt=""
              className="h-24 w-24 rounded-full object-cover ring-2 ring-accent-soft"
            />
          </div>
        )}
        <dl className="grid flex-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          {rows.map((row) => (
            <div key={row.label}>
              <dt className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                {row.label}
              </dt>
              <dd className="mt-1 text-sm text-ink leading-relaxed">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </GlassPanel>
  );
}
