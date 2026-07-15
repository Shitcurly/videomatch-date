"use client";

import { Camera, ChevronDown, UserRound } from "lucide-react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { ProfileField } from "@/components/profile/profile-field";
import { GENDER_OPTIONS } from "@/lib/profile-field-options";
import { cn } from "@/lib/utils";

type EditBasicsCardProps = {
  open: boolean;
  onToggle: () => void;
  filled: number;
  total: number;
  headline: string;
  bio: string;
  birthDate: string;
  gender: string;
  avatarSrc: string | null;
  fieldErrors: Record<string, string>;
  saving: boolean;
  disabled?: boolean;
  onHeadlineChange: (value: string) => void;
  onBioChange: (value: string) => void;
  onBirthDateChange: (value: string) => void;
  onGenderChange: (value: string) => void;
  onAvatarChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: () => void;
};

export function EditBasicsCard({
  open,
  onToggle,
  filled,
  total,
  headline,
  bio,
  birthDate,
  gender,
  avatarSrc,
  fieldErrors,
  saving,
  disabled = saving,
  onHeadlineChange,
  onBioChange,
  onBirthDateChange,
  onGenderChange,
  onAvatarChange,
  onSave,
}: EditBasicsCardProps) {
  const hasError = ["headline", "bio", "birth_date", "gender", "avatar"].some(
    (k) => fieldErrors[k],
  );
  const complete = filled === total;

  return (
    <GlassPanel id="edit-basics" className="shrink-0 scroll-mt-24 overflow-hidden p-0">
      <button
        type="button"
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left sm:gap-4 sm:px-5 sm:py-4"
        onClick={onToggle}
        aria-expanded={open}
      >
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
            hasError
              ? "bg-danger/15 text-danger"
              : complete
                ? "bg-accent-soft/70 text-ink"
                : "bg-input text-ink-muted",
          )}
        >
          <UserRound size={18} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="font-display text-base text-ink sm:text-lg">Basics</span>
            {hasError && (
              <span className="rounded-full bg-danger/15 px-2 py-0.5 text-[10px] font-medium text-danger">
                Needs attention
              </span>
            )}
          </span>
          <span className="mt-0.5 block text-xs text-ink-muted">
            Headline, bio, and essentials · {filled}/{total} filled
          </span>
        </span>
        <ChevronDown
          className={cn(
            "shrink-0 text-ink-muted transition-transform duration-200",
            open && "rotate-180",
          )}
          size={18}
          aria-hidden
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-accent-soft/50 px-4 pb-4 pt-3 sm:px-5 sm:pb-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
            <div className="flex shrink-0 flex-col items-center gap-1.5 sm:pt-1">
              <label className="group relative cursor-pointer">
                <div
                  className={cn(
                    "h-16 w-16 overflow-hidden rounded-full bg-accent-soft/60 ring-2 transition sm:h-20 sm:w-20",
                    "group-hover:ring-accent",
                    fieldErrors.avatar ? "ring-danger" : "ring-accent-soft",
                  )}
                >
                  {avatarSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarSrc}
                      alt="Your profile photo"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-ink-muted">
                      <Camera size={24} />
                    </div>
                  )}
                </div>
                <span
                  className={cn(
                    "pointer-events-none absolute inset-0 hidden items-center justify-center rounded-full",
                    "bg-ink/45 text-[11px] font-medium text-surface opacity-0 transition",
                    "sm:flex sm:group-hover:opacity-100",
                  )}
                >
                  Change
                </span>
                <span
                  className={cn(
                    "absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full",
                    "border-2 border-surface bg-accent text-[var(--accent-fg,#1a1614)] sm:hidden",
                  )}
                  aria-hidden
                >
                  <Camera size={11} />
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={onAvatarChange}
                  disabled={disabled}
                />
              </label>
              {fieldErrors.avatar && (
                <p className="max-w-[8rem] text-center text-xs text-danger" role="alert">
                  {fieldErrors.avatar}
                </p>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <ProfileField
                label="Headline"
                name="headline"
                value={headline}
                onChange={onHeadlineChange}
                error={fieldErrors.headline}
                placeholder="One line that captures you"
              />
              <ProfileField
                label="Bio"
                name="bio"
                type="textarea"
                rows={3}
                value={bio}
                onChange={onBioChange}
                error={fieldErrors.bio}
                placeholder="Tell your story in a few sentences"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <ProfileField
                  label="Birth date"
                  name="birth_date"
                  type="date"
                  value={birthDate}
                  onChange={onBirthDateChange}
                  error={fieldErrors.birth_date}
                />
                <ProfileField
                  label="Gender"
                  name="gender"
                  type="select"
                  value={gender}
                  onChange={onGenderChange}
                  error={fieldErrors.gender}
                  options={GENDER_OPTIONS}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="button" size="sm" disabled={disabled} onClick={onSave}>
              {saving ? "Saving…" : "Save basics"}
            </Button>
          </div>
        </div>
      )}
    </GlassPanel>
  );
}
