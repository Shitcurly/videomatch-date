"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Camera, ChevronDown, Video } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { FormErrors } from "@/components/ui/form-errors";
import { ProfileField } from "@/components/profile/profile-field";
import { PhotoManager } from "@/components/profile/photo-manager";
import { ProfileSummary } from "@/components/profile/profile-summary";
import { TapestryProgress } from "@/components/profile/tapestry-progress";
import {
  basicsPayload,
  draftFromProfileData,
  mergeDraftFromServer,
  sectionPayload,
  SECTION_KEYS,
  type ProfileDraft,
} from "@/lib/profile-draft";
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
  type SelectOption,
} from "@/lib/profile-field-options";
import {
  api,
  ApiError,
  type ProfileData,
  type ProfileSectionKey,
} from "@/lib/api";
import { mediaUrl } from "@/lib/media-url";
import {
  fieldLabel,
  flattenValidationErrors,
  formatValidationSummary,
} from "@/lib/validation-errors";
import { cn } from "@/lib/utils";
import { BlockedUsersPanel } from "@/components/safety/blocked-users-panel";

type SectionFieldConfig = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "select";
  options?: SelectOption[];
  placeholder?: string;
};

const SECTION_CONFIG: Record<
  ProfileSectionKey,
  { title: string; fields: SectionFieldConfig[] }
> = {
  appearance: {
    title: "Physical attributes",
    fields: [
      { key: "height", label: "Height", type: "select", options: HEIGHT_OPTIONS },
      { key: "weight", label: "Weight range", type: "select", options: WEIGHT_OPTIONS },
      { key: "body_type", label: "Body type", type: "select", options: BODY_TYPE_OPTIONS },
      { key: "hair_color", label: "Hair color", type: "select", options: HAIR_COLOR_OPTIONS },
      { key: "eye_color", label: "Eye color", type: "select", options: EYE_COLOR_OPTIONS },
    ],
  },
  education: {
    title: "Education & beliefs",
    fields: [
      { key: "education", label: "Education", type: "select", options: EDUCATION_OPTIONS },
      { key: "religion", label: "Religion", type: "select", options: RELIGION_OPTIONS },
      {
        key: "political_views",
        label: "Political views",
        type: "select",
        options: POLITICAL_VIEWS_OPTIONS,
      },
    ],
  },
  personality: {
    title: "More about you",
    fields: [
      {
        key: "social_level",
        label: "How social are you?",
        type: "select",
        options: SOCIAL_LEVEL_OPTIONS,
      },
      {
        key: "looking_for",
        label: "What are you looking for?",
        type: "select",
        options: LOOKING_FOR_OPTIONS,
      },
      { key: "smoke", label: "Do you smoke?", type: "select", options: YES_NO_SOMETIMES_OPTIONS },
      { key: "drink", label: "Do you drink?", type: "select", options: DRINK_OPTIONS },
    ],
  },
  skills: {
    title: "What you are really good at",
    fields: [
      {
        key: "strengths",
        label: "Your strengths",
        type: "textarea",
        placeholder: "A few sentences about what you're great at…",
      },
    ],
  },
};

function errorList(fieldErrors: Record<string, string>): string[] {
  return Object.entries(fieldErrors).map(
    ([key, msg]) => `${fieldLabel(key)}: ${msg}`,
  );
}

export default function ProfilePage() {
  const [data, setData] = useState<ProfileData | null>(null);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<ProfileSectionKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarToken, setAvatarToken] = useState(0);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .getProfile()
      .then((r) => {
        setData(r.data);
        setDraft(draftFromProfileData(r.data));
        setOpenSections(Object.keys(SECTION_CONFIG) as ProfileSectionKey[]);
      })
      .catch((e: ApiError) => {
        setError(e.message);
        setFieldErrors({});
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  function handleApiError(err: unknown, fallback: string) {
    if (err instanceof ApiError && err.errors) {
      setFieldErrors(flattenValidationErrors(err.errors));
      setError(formatValidationSummary(err.errors) ?? err.message);
      return;
    }
    setFieldErrors({});
    setError(err instanceof ApiError ? err.message : fallback);
  }

  function clearFeedback() {
    setError(null);
    setFieldErrors({});
    setMessage(null);
  }

  function applySaveResult(
    res: { data: ProfileData; message: string },
    saved: "basics" | ProfileSectionKey | "all",
    successMessage: string,
  ) {
    setData(res.data);
    setDraft((current) =>
      current
        ? saved === "all"
          ? draftFromProfileData(res.data)
          : mergeDraftFromServer(current, res.data, saved)
        : draftFromProfileData(res.data),
    );
    setFieldErrors({});
    setMessage(successMessage);
  }

  async function saveBasics() {
    if (!draft) return;
    setSaving(true);
    clearFeedback();
    try {
      const res = await api.updateProfile(basicsPayload(draft));
      applySaveResult(res, "basics", "Basics saved.");
    } catch (err) {
      handleApiError(err, "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function saveSection(section: ProfileSectionKey) {
    if (!draft) return;
    setSaving(true);
    clearFeedback();
    const config = SECTION_CONFIG[section];
    try {
      const res = await api.updateSection(section, sectionPayload(draft, section));
      applySaveResult(res, section, `${config.title} saved.`);
    } catch (err) {
      handleApiError(err, "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function saveAll() {
    if (!draft) return;
    setSaving(true);
    clearFeedback();
    try {
      let res = await api.updateProfile(basicsPayload(draft));
      for (const section of SECTION_KEYS) {
        res = await api.updateSection(section, sectionPayload(draft, section));
      }
      applySaveResult(res, "all", "Entire profile saved.");
    } catch (err) {
      handleApiError(err, "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const preview = URL.createObjectURL(file);
    setAvatarPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return preview;
    });

    setSaving(true);
    clearFeedback();

    try {
      const res = await api.uploadAvatar(file);
      setAvatarPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setData(res.data);
      setDraft((current) =>
        current ? mergeDraftFromServer(current, res.data, "basics") : draftFromProfileData(res.data),
      );
      setAvatarToken(Date.now());
      setFieldErrors({});
      setMessage("Photo updated.");
    } catch (err) {
      setAvatarPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      handleApiError(err, "Upload failed");
    } finally {
      setSaving(false);
      e.target.value = "";
    }
  }

  const profile = data?.profile;
  const percent = data?.completion.percent ?? 0;
  const avatarSrc =
    avatarPreview ?? mediaUrl(profile?.avatar_url ?? null, avatarToken);
  const bannerErrors = error ? errorList(fieldErrors) : [];

  function toggleSection(section: ProfileSectionKey) {
    setOpenSections((prev) =>
      prev.includes(section) ? prev.filter((s) => s !== section) : [...prev, section],
    );
  }

  if (loading && !draft) {
    return (
      <AppShell>
        <p className="text-ink-muted">Loading your profile…</p>
      </AppShell>
    );
  }

  if (!draft) {
    return null;
  }

  return (
    <AppShell completionPercent={percent}>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl text-ink">Your profile</h1>
          <p className="mt-2 text-ink-muted">
            Edit any section, then save that section — or save everything at once.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={saveAll} disabled={saving}>
            Save all
          </Button>
          <Link href="/settings">
            <Button variant="secondary">Theme</Button>
          </Link>
          <Link href="/profile/intro-reel">
            <Button variant="secondary" className="gap-2">
              <Video size={18} />
              Intro reel
            </Button>
          </Link>
        </div>
      </div>

      {message && (
        <p className="mb-4 rounded-lg bg-muted-fill px-4 py-3 text-sm text-ink">{message}</p>
      )}
      {error && (
        <FormErrors className="mb-4" messages={bannerErrors.length > 0 ? bannerErrors : [error]} />
      )}

      {data && (
        <>
          <GlassPanel className="mb-8 p-6">
            <TapestryProgress
              percent={data.completion.percent}
              sections={data.completion.sections}
            />
          </GlassPanel>
          <ProfileSummary data={data} />
        </>
      )}

      <GlassPanel className="mb-8 p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div className="flex flex-col items-center gap-2">
            <label className="group relative cursor-pointer">
              <div
                className={cn(
                  "h-28 w-28 overflow-hidden rounded-full bg-accent-soft/60 ring-2",
                  fieldErrors.avatar ? "ring-danger" : "ring-accent-soft",
                )}
              >
                {avatarSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarSrc}
                    alt="Avatar"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-ink-muted">
                    <Camera size={32} />
                  </div>
                )}
              </div>
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/0 text-xs text-surface opacity-0 transition group-hover:bg-ink/40 group-hover:opacity-100">
                Change
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={onAvatarChange}
                disabled={saving}
              />
            </label>
            {fieldErrors.avatar && (
              <p className="max-w-[11rem] text-center text-xs text-danger" role="alert">
                {fieldErrors.avatar}
              </p>
            )}
          </div>

          <div className="flex-1 space-y-4 w-full">
            <ProfileField
              label="Headline"
              name="headline"
              value={draft.headline}
              onChange={(v) => setDraft((d) => (d ? { ...d, headline: v } : d))}
              error={fieldErrors.headline}
              placeholder="One line that captures you"
            />
            <ProfileField
              label="Bio"
              name="bio"
              type="textarea"
              rows={3}
              value={draft.bio}
              onChange={(v) => setDraft((d) => (d ? { ...d, bio: v } : d))}
              error={fieldErrors.bio}
              placeholder="Tell your story in a few sentences"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <ProfileField
                label="Birth date"
                name="birth_date"
                type="date"
                value={draft.birth_date}
                onChange={(v) => setDraft((d) => (d ? { ...d, birth_date: v } : d))}
                error={fieldErrors.birth_date}
              />
              <ProfileField
                label="Gender"
                name="gender"
                type="select"
                value={draft.gender}
                onChange={(v) => setDraft((d) => (d ? { ...d, gender: v } : d))}
                error={fieldErrors.gender}
                options={GENDER_OPTIONS}
              />
            </div>
            <Button type="button" disabled={saving} onClick={saveBasics}>
              Save basics
            </Button>
          </div>
        </div>
      </GlassPanel>

      <PhotoManager />

      <div className="space-y-4">
        {(Object.keys(SECTION_CONFIG) as ProfileSectionKey[]).map((section) => {
          const config = SECTION_CONFIG[section];
          const isOpen = openSections.includes(section);
          const sectionHasError = config.fields.some((f) => fieldErrors[f.key]);

          return (
            <GlassPanel key={section} className="overflow-hidden">
              <button
                type="button"
                className="flex w-full items-center justify-between p-6 text-left"
                onClick={() => toggleSection(section)}
              >
                <span className="font-display text-lg text-ink">
                  {config.title}
                  {sectionHasError && (
                    <span className="ml-2 text-sm font-sans text-danger">· needs attention</span>
                  )}
                </span>
                <ChevronDown
                  className={cn("text-ink-muted transition", isOpen && "rotate-180")}
                  size={20}
                />
              </button>
              {isOpen && (
                <div className="space-y-4 border-t border-accent-soft/60 px-6 pb-6 pt-2">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {config.fields.map((field) => (
                      <div
                        key={field.key}
                        className={field.type === "textarea" ? "sm:col-span-2" : undefined}
                      >
                        <ProfileField
                          label={field.label}
                          name={field.key}
                          type={field.type ?? "text"}
                          options={field.options}
                          placeholder={field.placeholder}
                          rows={field.type === "textarea" ? 4 : undefined}
                          value={draft[section][field.key] ?? ""}
                          onChange={(v) =>
                            setDraft((d) =>
                              d
                                ? {
                                    ...d,
                                    [section]: { ...d[section], [field.key]: v },
                                  }
                                : d,
                            )
                          }
                          error={fieldErrors[field.key]}
                        />
                      </div>
                    ))}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={saving}
                    onClick={() => saveSection(section)}
                  >
                    Save {config.title.toLowerCase()}
                  </Button>
                </div>
              )}
            </GlassPanel>
          );
        })}

        <BlockedUsersPanel />
      </div>
    </AppShell>
  );
}
