import type { ProfileData } from "@/lib/api";

/** Stable key so uncontrolled forms remount when profile data loads or updates. */
export function profileFormKey(data: ProfileData | null): string {
  if (!data?.profile) return "loading";

  const p = data.profile;
  return [
    data.user.id,
    p.headline ?? "",
    p.bio ?? "",
    p.birth_date ?? "",
    p.gender ?? "",
    p.avatar_url ?? "",
    JSON.stringify(p.appearance),
    JSON.stringify(p.education),
    JSON.stringify(p.personality),
    JSON.stringify(p.skills),
  ].join("|");
}
