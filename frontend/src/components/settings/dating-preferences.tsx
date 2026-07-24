"use client";

import { useEffect, useState } from "react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { ProfileField } from "@/components/profile/profile-field";
import { GENDER_OPTIONS, filterDropdownOptions } from "@/lib/profile-field-options";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Genders a member can choose to meet (excludes the "prefer not to say" placeholder). */
const SEEKING_OPTIONS = filterDropdownOptions(GENDER_OPTIONS).filter(
  (o) => o.value !== "prefer-not-to-say",
);

export function DatingPreferences({ embedded = false }: { embedded?: boolean }) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState("");
  const [seeking, setSeeking] = useState<string[]>([]);
  const [ageMin, setAgeMin] = useState("");
  const [ageMax, setAgeMax] = useState("");

  useEffect(() => {
    api
      .getProfile()
      .then((r) => {
        const p = r.data.profile;
        if (!p) return;
        setBirthDate(p.birth_date ?? "");
        setGender(p.gender ?? "");
        setSeeking(p.seeking_genders ?? []);
        setAgeMin(p.pref_age_min != null ? String(p.pref_age_min) : "");
        setAgeMax(p.pref_age_max != null ? String(p.pref_age_max) : "");
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  function toggleSeeking(value: string) {
    setSeeking((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setBusy(true);
    try {
      await api.updateProfile({
        birth_date: birthDate || null,
        gender: gender || null,
        seeking_genders: seeking,
        pref_age_min: ageMin ? Number(ageMin) : null,
        pref_age_max: ageMax ? Number(ageMax) : null,
      });
      setSuccess("Matching preferences saved.");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not save preferences. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  const body = (
    <>
      {!embedded && (
        <div className="mb-5">
          <h2 className="font-display text-xl text-ink">Matching preferences</h2>
          <p className="mt-2 text-sm text-ink-muted">
            These shape who appears in your curated introductions — and who you appear
            to. We only introduce people when it&apos;s a mutual fit.
          </p>
        </div>
      )}

      {error && (
        <p className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      {success && (
        <p className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">
          {success}
        </p>
      )}

      <form className="space-y-5" onSubmit={handleSave}>
        <div className="grid gap-4 sm:grid-cols-2">
          <ProfileField
            label="Your gender"
            name="gender"
            type="select"
            value={gender}
            onChange={setGender}
            options={GENDER_OPTIONS}
          />
          <ProfileField
            label="Birth date"
            name="birth_date"
            type="date"
            value={birthDate}
            onChange={setBirthDate}
          />
        </div>
        <p className="-mt-2 text-xs text-ink-muted">
          Only your age is ever shown to others — never your birth date. You must be 18+.
        </p>

        <fieldset>
          <legend className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Show me
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {SEEKING_OPTIONS.map((opt) => {
              const active = seeking.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleSeeking(opt.value)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                    active
                      ? "border-accent bg-accent-soft text-ink"
                      : "border-accent-soft text-ink-muted hover:border-accent/60",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            Leave all unselected to stay open to everyone.
          </p>
        </fieldset>

        <fieldset>
          <legend className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Age range
          </legend>
          <div className="mt-2 flex items-center gap-3">
            <label className="flex-1">
              <span className="sr-only">Minimum age</span>
              <input
                type="number"
                inputMode="numeric"
                min={18}
                max={120}
                value={ageMin}
                onChange={(e) => setAgeMin(e.target.value)}
                placeholder="18"
                className="w-full rounded-xl border border-accent-soft bg-input px-4 py-2.5 text-ink outline-none transition-colors focus:border-accent"
              />
            </label>
            <span className="text-ink-muted">to</span>
            <label className="flex-1">
              <span className="sr-only">Maximum age</span>
              <input
                type="number"
                inputMode="numeric"
                min={18}
                max={120}
                value={ageMax}
                onChange={(e) => setAgeMax(e.target.value)}
                placeholder="99"
                className="w-full rounded-xl border border-accent-soft bg-input px-4 py-2.5 text-ink outline-none transition-colors focus:border-accent"
              />
            </label>
          </div>
        </fieldset>

        <Button type="submit" size="sm" disabled={loading || busy}>
          {busy ? "Saving…" : "Save preferences"}
        </Button>
      </form>
    </>
  );

  if (embedded) return <div>{body}</div>;

  return <GlassPanel className="mt-6 p-6 md:p-8">{body}</GlassPanel>;
}
