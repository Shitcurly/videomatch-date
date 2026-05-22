"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Camera, ChevronDown, Video } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { TapestryProgress } from "@/components/profile/tapestry-progress";
import {
  api,
  ApiError,
  type ProfileData,
  type ProfileSectionKey,
} from "@/lib/api";
import { cn } from "@/lib/utils";

const SECTION_CONFIG: Record<
  ProfileSectionKey,
  { title: string; fields: { key: string; label: string; type?: string }[] }
> = {
  appearance: {
    title: "Appearance",
    fields: [
      { key: "height", label: "Height" },
      { key: "weight", label: "Weight" },
      { key: "body_type", label: "Body type" },
      { key: "hair_color", label: "Hair color" },
      { key: "eye_color", label: "Eye color" },
    ],
  },
  education: {
    title: "Education & beliefs",
    fields: [
      { key: "education", label: "Education" },
      { key: "religion", label: "Religion" },
      { key: "political_views", label: "Political views" },
    ],
  },
  personality: {
    title: "More about you",
    fields: [
      { key: "social_level", label: "How social are you?" },
      { key: "looking_for", label: "What are you looking for?" },
      { key: "smoke", label: "Do you smoke?" },
      { key: "drink", label: "Do you drink?" },
    ],
  },
  skills: {
    title: "What you are really good at",
    fields: [{ key: "strengths", label: "Your strengths", type: "textarea" }],
  },
};

export default function ProfilePage() {
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<ProfileSectionKey | null>("appearance");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    api
      .getProfile()
      .then((r) => setData(r.data))
      .catch((e: ApiError) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveBasics(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const form = new FormData(e.currentTarget);
    try {
      const res = await api.updateProfile({
        headline: form.get("headline") || null,
        bio: form.get("bio") || null,
        gender: form.get("gender") || null,
        birth_date: form.get("birth_date") || null,
      });
      setData(res.data);
      setMessage("Profile saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function saveSection(section: ProfileSectionKey, form: HTMLFormElement) {
    setSaving(true);
    setError(null);
    const config = SECTION_CONFIG[section];
    const payload: Record<string, string> = {};
    config.fields.forEach((f) => {
      payload[f.key] = String(form.get(f.key) ?? "");
    });
    try {
      const res = await api.updateSection(section, payload);
      setData(res.data);
      setMessage(`${config.title} saved.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.uploadAvatar(file);
      setData(res.data);
      setMessage("Photo updated.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setSaving(false);
    }
  }

  const profile = data?.profile;
  const percent = data?.completion.percent ?? 0;

  return (
    <AppShell completionPercent={percent}>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl text-ink">Your profile</h1>
          <p className="mt-2 text-ink-muted">Build your identity tapestry</p>
        </div>
        <Link href="/profile/intro-reel">
          <Button className="gap-2">
            <Video size={18} />
            Intro reel
          </Button>
        </Link>
      </div>

      {message && (
        <p className="mb-4 rounded-lg bg-sage/15 px-4 py-3 text-sm text-ink">{message}</p>
      )}
      {error && (
        <p className="mb-4 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
      )}

      {data && (
        <GlassPanel className="mb-8 p-6">
          <TapestryProgress
            percent={data.completion.percent}
            sections={data.completion.sections}
          />
        </GlassPanel>
      )}

      <GlassPanel className="mb-8 p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <label className="group relative cursor-pointer">
            <div className="h-28 w-28 overflow-hidden rounded-full bg-accent-soft/60 ring-2 ring-accent-soft">
              {profile?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar_url}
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
            />
          </label>

          <form className="flex-1 space-y-4 w-full" onSubmit={saveBasics}>
            <Field label="Headline" name="headline" defaultValue={profile?.headline ?? ""} />
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Bio
              </span>
              <textarea
                name="bio"
                rows={3}
                defaultValue={profile?.bio ?? ""}
                className="mt-1 w-full rounded-xl border border-accent-soft bg-surface/80 px-4 py-3 text-ink outline-none focus:border-accent"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Birth date"
                name="birth_date"
                type="date"
                defaultValue={profile?.birth_date ?? ""}
              />
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  Gender
                </span>
                <select
                  name="gender"
                  defaultValue={profile?.gender ?? ""}
                  className="mt-1 w-full rounded-xl border border-accent-soft bg-surface/80 px-4 py-3 text-ink"
                >
                  <option value="">Select…</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="non-binary">Non-binary</option>
                  <option value="other">Other</option>
                  <option value="prefer-not-to-say">Prefer not to say</option>
                </select>
              </label>
            </div>
            <Button type="submit" disabled={saving}>
              Save basics
            </Button>
          </form>
        </div>
      </GlassPanel>

      <div className="space-y-4">
        {(Object.keys(SECTION_CONFIG) as ProfileSectionKey[]).map((section) => {
          const config = SECTION_CONFIG[section];
          const sectionData = profile?.[section] ?? {};
          const isOpen = openSection === section;

          return (
            <GlassPanel key={section} className="overflow-hidden">
              <button
                type="button"
                className="flex w-full items-center justify-between p-6 text-left"
                onClick={() => setOpenSection(isOpen ? null : section)}
              >
                <span className="font-display text-lg text-ink">{config.title}</span>
                <ChevronDown
                  className={cn("text-ink-muted transition", isOpen && "rotate-180")}
                  size={20}
                />
              </button>
              {isOpen && (
                <form
                  className="space-y-4 border-t border-accent-soft/60 px-6 pb-6 pt-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveSection(section, e.currentTarget);
                  }}
                >
                  {config.fields.map((field) =>
                    field.type === "textarea" ? (
                      <label key={field.key} className="block">
                        <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                          {field.label}
                        </span>
                        <textarea
                          name={field.key}
                          rows={4}
                          defaultValue={sectionData[field.key] ?? ""}
                          className="mt-1 w-full rounded-xl border border-accent-soft bg-surface/80 px-4 py-3 text-ink outline-none focus:border-accent"
                        />
                      </label>
                    ) : (
                      <Field
                        key={field.key}
                        label={field.label}
                        name={field.key}
                        defaultValue={sectionData[field.key] ?? ""}
                      />
                    ),
                  )}
                  <Button type="submit" size="sm" disabled={saving}>
                    Save section
                  </Button>
                </form>
              )}
            </GlassPanel>
          );
        })}
      </div>
    </AppShell>
  );
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
        {label}
      </span>
      <input
        name={name}
        type={type}
        defaultValue={defaultValue}
        className="mt-1 w-full rounded-xl border border-accent-soft bg-surface/80 px-4 py-3 text-ink outline-none focus:border-accent"
      />
    </label>
  );
}
