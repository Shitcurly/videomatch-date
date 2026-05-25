import type { SelectOption } from "@/lib/profile-field-options";

/** Human-readable label for a stored select value. */
export function displaySelectValue(
  value: string | undefined | null,
  options?: SelectOption[],
): string | null {
  const v = value?.trim();
  if (!v) return null;
  const match = options?.find((o) => o.value === v);
  if (match) return match.label;
  return v.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
