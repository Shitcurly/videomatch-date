import type { ProfileData, ProfileSectionKey } from "@/lib/api";

export type ProfileDraft = {
  headline: string;
  bio: string;
  birth_date: string;
  gender: string;
  appearance: Record<string, string>;
  education: Record<string, string>;
  personality: Record<string, string>;
  skills: Record<string, string>;
};

const SECTION_KEYS: ProfileSectionKey[] = [
  "appearance",
  "education",
  "personality",
  "skills",
];

export function emptyProfileDraft(): ProfileDraft {
  return {
    headline: "",
    bio: "",
    birth_date: "",
    gender: "",
    appearance: {},
    education: {},
    personality: {},
    skills: {},
  };
}

export function draftFromProfileData(data: ProfileData): ProfileDraft {
  const p = data.profile;
  if (!p) return emptyProfileDraft();

  return {
    headline: p.headline ?? "",
    bio: p.bio ?? "",
    birth_date: p.birth_date ?? "",
    gender: p.gender ?? "",
    appearance: { ...p.appearance },
    education: { ...p.education },
    personality: { ...p.personality },
    skills: { ...p.skills },
  };
}

/** After API save, refresh draft from server without dropping in-progress edits in other groups. */
export function mergeDraftFromServer(
  current: ProfileDraft,
  data: ProfileData,
  saved: "basics" | ProfileSectionKey,
): ProfileDraft {
  const next = draftFromProfileData(data);

  if (saved === "basics") {
    return {
      ...current,
      headline: next.headline,
      bio: next.bio,
      birth_date: next.birth_date,
      gender: next.gender,
    };
  }

  return {
    ...current,
    [saved]: next[saved],
  };
}

export function basicsPayload(draft: ProfileDraft) {
  return {
    headline: draft.headline.trim() || null,
    bio: draft.bio.trim() || null,
    gender: draft.gender || null,
    birth_date: draft.birth_date || null,
  };
}

export function sectionPayload(
  draft: ProfileDraft,
  section: ProfileSectionKey,
): Record<string, string> {
  return { ...draft[section] };
}

export { SECTION_KEYS };
