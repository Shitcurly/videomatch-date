"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  GraduationCap,
  Heart,
  Palette,
  Sparkles,
  Video,
} from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { FormErrors } from "@/components/ui/form-errors";
import { ProfileField } from "@/components/profile/profile-field";
import { EditBasicsCard } from "@/components/profile/edit-basics-card";
import { PhotoManager } from "@/components/profile/photo-manager";
import { ProfileSummary } from "@/components/profile/profile-summary";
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

type EditPanel = "basics" | "photos" | ProfileSectionKey;

const SECTION_CONFIG: Record<
  ProfileSectionKey,
  {
    title: string;
    description: string;
    icon: typeof Palette;
    fields: SectionFieldConfig[];
  }
> = {
  appearance: {
    title: "Physical attributes",
    description: "Height, build, and features",
    icon: Palette,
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
    description: "Background and worldview",
    icon: GraduationCap,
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
    title: "Lifestyle",
    description: "Social style and preferences",
    icon: Heart,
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
    title: "Strengths",
    description: "What you are really good at",
    icon: Sparkles,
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

const BASICS_KEYS = ["headline", "bio", "birth_date", "gender"] as const;

function errorList(fieldErrors: Record<string, string>): string[] {
  return Object.entries(fieldErrors).map(
    ([key, msg]) => `${fieldLabel(key)}: ${msg}`,
  );
}

function sectionFilledCount(
  draft: ProfileDraft,
  section: ProfileSectionKey,
): { filled: number; total: number } {
  const fields = SECTION_CONFIG[section].fields;
  const filled = fields.filter((f) => Boolean(draft[section][f.key]?.trim())).length;
  return { filled, total: fields.length };
}

function basicsFilledCount(draft: ProfileDraft): { filled: number; total: number } {
  const filled = BASICS_KEYS.filter((k) => Boolean(draft[k]?.trim())).length;
  return { filled, total: BASICS_KEYS.length };
}

export default function ProfilePage() {
  const [data, setData] = useState<ProfileData | null>(null);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [openPanels, setOpenPanels] = useState<EditPanel[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<"basics" | "all" | "avatar" | ProfileSectionKey | null>(
    null,
  );
  const saving = savingKey !== null;
  const [avatarToken, setAvatarToken] = useState(0);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    api
      .getProfile()
      .then((r) => {
        setData(r.data);
        setDraft(draftFromProfileData(r.data));
        setOpenPanels([]);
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

  // Open panels that need attention after validation errors.
  useEffect(() => {
    const keys = Object.keys(fieldErrors);
    if (keys.length === 0) return;

    setOpenPanels((prev) => {
      const next = new Set(prev);
      if (keys.some((k) => [...BASICS_KEYS, "avatar"].includes(k))) {
        next.add("basics");
      }
      for (const section of Object.keys(SECTION_CONFIG) as ProfileSectionKey[]) {
        if (SECTION_CONFIG[section].fields.some((f) => fieldErrors[f.key])) {
          next.add(section);
        }
      }
      return Array.from(next);
    });

    const target = keys.some((k) => [...BASICS_KEYS, "avatar"].includes(k))
      ? "edit-basics"
      : undefined;
    if (target) {
      requestAnimationFrame(() => {
        document.getElementById(target)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  }, [fieldErrors]);

  // Deep-link: #edit-basics / #edit-photos / #edit-appearance opens that panel.
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (!hash.startsWith("edit-")) return;
    const panel = hash.slice("edit-".length) as EditPanel;
    const valid: EditPanel[] = [
      "basics",
      "photos",
      ...(Object.keys(SECTION_CONFIG) as ProfileSectionKey[]),
    ];
    if (!valid.includes(panel)) return;
    setOpenPanels((prev) => (prev.includes(panel) ? prev : [...prev, panel]));
  }, []);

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
    setSavingKey("basics");
    clearFeedback();
    try {
      const res = await api.updateProfile(basicsPayload(draft));
      applySaveResult(res, "basics", "Basics saved.");
    } catch (err) {
      handleApiError(err, "Save failed");
    } finally {
      setSavingKey(null);
    }
  }

  async function saveSection(section: ProfileSectionKey) {
    if (!draft) return;
    setSavingKey(section);
    clearFeedback();
    const config = SECTION_CONFIG[section];
    try {
      const res = await api.updateSection(section, sectionPayload(draft, section));
      applySaveResult(res, section, `${config.title} saved.`);
    } catch (err) {
      handleApiError(err, "Save failed");
    } finally {
      setSavingKey(null);
    }
  }

  async function saveAll() {
    if (!draft) return;
    setSavingKey("all");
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
      setSavingKey(null);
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

    setSavingKey("avatar");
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
      setSavingKey(null);
      e.target.value = "";
    }
  }

  const profile = data?.profile;
  const percent = data?.completion.percent ?? 0;
  const avatarSrc =
    avatarPreview ?? mediaUrl(profile?.avatar_url ?? null, avatarToken);
  const bannerErrors = error ? errorList(fieldErrors) : [];

  function togglePanel(panel: EditPanel) {
    setOpenPanels((prev) =>
      prev.includes(panel) ? prev.filter((p) => p !== panel) : [...prev, panel],
    );
  }

  function openAndScroll(panel: EditPanel) {
    setOpenPanels((prev) => (prev.includes(panel) ? prev : [...prev, panel]));
    requestAnimationFrame(() => {
      document.getElementById(`edit-${panel}`)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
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

  const basicsFill = basicsFilledCount(draft);

  return (
    <AppShell completionPercent={percent}>
      <div className="flex w-full min-w-0 shrink-0 flex-col pb-6 md:pb-0">
        <header className="mb-4 flex shrink-0 items-center justify-between gap-3 sm:mb-6">
          <div className="min-w-0">
            <h1 className="font-display text-2xl text-ink sm:text-3xl">Your profile</h1>
            <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
              Expand a section to edit · {percent}% complete
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button size="sm" onClick={saveAll} disabled={saving}>
              {savingKey === "all" ? "Saving…" : "Save all"}
            </Button>
            <Link href="/profile/intro-reel">
              <Button size="sm" variant="secondary" className="gap-1.5 px-3">
                <Video size={16} />
                <span className="hidden sm:inline">Intro</span>
              </Button>
            </Link>
          </div>
        </header>

        {message && (
          <p
            className="mb-3 rounded-xl border border-accent-soft/50 bg-muted-fill px-4 py-2.5 text-sm text-ink"
            role="status"
          >
            {message}
          </p>
        )}
        {error && (
          <FormErrors
            className="mb-3"
            messages={bannerErrors.length > 0 ? bannerErrors : [error]}
          />
        )}

        {data && (
          <ProfileSummary
            data={data}
            onEditBasics={() => openAndScroll("basics")}
          />
        )}

        <div className="mb-2.5 mt-1 flex items-center gap-3">
          <h2 className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Edit
          </h2>
          <div className="h-px flex-1 bg-accent-soft/50" />
        </div>

        <div className="shrink-0 space-y-2 sm:space-y-2.5">
          <EditBasicsCard
            open={openPanels.includes("basics")}
            onToggle={() => togglePanel("basics")}
            filled={basicsFill.filled}
            total={basicsFill.total}
            headline={draft.headline}
            bio={draft.bio}
            birthDate={draft.birth_date}
            gender={draft.gender}
            avatarSrc={avatarSrc}
            fieldErrors={fieldErrors}
            saving={savingKey === "basics"}
            disabled={saving}
            onHeadlineChange={(v) => setDraft((d) => (d ? { ...d, headline: v } : d))}
            onBioChange={(v) => setDraft((d) => (d ? { ...d, bio: v } : d))}
            onBirthDateChange={(v) => setDraft((d) => (d ? { ...d, birth_date: v } : d))}
            onGenderChange={(v) => setDraft((d) => (d ? { ...d, gender: v } : d))}
            onAvatarChange={onAvatarChange}
            onSave={saveBasics}
          />

          <PhotoManager
            open={openPanels.includes("photos")}
            onToggle={() => togglePanel("photos")}
          />

          {(Object.keys(SECTION_CONFIG) as ProfileSectionKey[]).map((section) => {
            const config = SECTION_CONFIG[section];
            const isOpen = openPanels.includes(section);
            const sectionHasError = config.fields.some((f) => fieldErrors[f.key]);
            const { filled, total } = sectionFilledCount(draft, section);
            const Icon = config.icon;

            return (
              <GlassPanel
                key={section}
                id={`edit-${section}`}
                className="shrink-0 scroll-mt-24 overflow-hidden p-0"
              >
                <button
                  type="button"
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left sm:gap-4 sm:px-5 sm:py-4"
                  onClick={() => togglePanel(section)}
                  aria-expanded={isOpen}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                      sectionHasError
                        ? "bg-danger/15 text-danger"
                        : filled === total
                          ? "bg-accent-soft/70 text-ink"
                          : "bg-input text-ink-muted",
                    )}
                  >
                    <Icon size={18} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="font-display text-base text-ink sm:text-lg">
                        {config.title}
                      </span>
                      {sectionHasError && (
                        <span className="rounded-full bg-danger/15 px-2 py-0.5 text-[10px] font-medium text-danger">
                          Needs attention
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">
                      {config.description} · {filled}/{total} filled
                    </span>
                  </span>
                  <ChevronDown
                    className={cn(
                      "shrink-0 text-ink-muted transition-transform duration-200",
                      isOpen && "rotate-180",
                    )}
                    size={18}
                    aria-hidden
                  />
                </button>

                {isOpen && (
                  <div className="space-y-3.5 border-t border-accent-soft/50 px-4 pb-4 pt-3 sm:px-5 sm:pb-5">
                    <div className="grid gap-3 sm:grid-cols-2 sm:gap-3.5">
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
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        disabled={saving}
                        onClick={() => saveSection(section)}
                      >
                        {savingKey === section
                          ? "Saving…"
                          : `Save ${config.title.toLowerCase()}`}
                      </Button>
                    </div>
                  </div>
                )}
              </GlassPanel>
            );
          })}

          <BlockedUsersPanel />
        </div>
      </div>
    </AppShell>
  );
}
