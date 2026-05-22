"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Upload, Link2, Trash2, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { api, ApiError, type ProfileData } from "@/lib/api";

type Tab = "upload" | "link";

export default function IntroReelPage() {
  const [data, setData] = useState<ProfileData | null>(null);
  const [tab, setTab] = useState<Tab>("upload");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    api.getProfile().then((r) => setData(r.data)).catch((e: ApiError) => setError(e.message));
  }, []);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Please select a video file before uploading.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      await api.uploadIntroReel(file);
      const res = await api.getProfile();
      setData(res.data);
      setMessage("Intro reel uploaded successfully.");
      setFile(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUploading(true);
    setError(null);
    const url = new FormData(e.currentTarget).get("external_url") as string;
    try {
      await api.saveIntroReelUrl(url);
      const res = await api.getProfile();
      setData(res.data);
      setMessage("Intro reel link saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Save failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Remove your intro reel?")) return;
    setUploading(true);
    try {
      await api.deleteIntroReel();
      const res = await api.getProfile();
      setData(res.data);
      setMessage("Intro reel removed.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Delete failed");
    } finally {
      setUploading(false);
    }
  }

  const reel = data?.intro_reel;
  const hasReel = reel?.status === "ready";

  return (
    <AppShell completionPercent={data?.completion.percent}>
      <Link
        href="/profile"
        className="mb-6 inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft size={16} />
        Back to profile
      </Link>

      <GlassPanel className="p-8 md:p-10">
        <h1 className="font-display text-3xl text-ink">Intro reel</h1>
        <p className="mt-3 max-w-xl text-ink-muted leading-relaxed">
          Record a 2–3 minute introduction. Guided prompts: what lights you up,
          a moment that shaped you, what you are looking for.
        </p>

        {message && (
          <p className="mt-4 rounded-lg bg-sage/15 px-4 py-3 text-sm text-ink">{message}</p>
        )}
        {error && (
          <p className="mt-4 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
            {error}
          </p>
        )}

        {hasReel && (
          <div className="mt-8 rounded-2xl border border-sage/30 bg-sage/10 p-6">
            <p className="text-sm font-medium text-ink">Current reel</p>
            {reel.video_url && (
              <video
                src={reel.video_url}
                controls
                className="mt-4 max-h-64 w-full rounded-xl bg-ink/5"
              />
            )}
            {reel.external_url && (
              <a
                href={reel.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-sm text-accent hover:underline"
              >
                {reel.external_url}
              </a>
            )}
            <p className="mt-2 text-xs text-ink-muted capitalize">
              Source: {reel.source} · {reel.status}
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-4 gap-2 text-danger"
              onClick={handleDelete}
              disabled={uploading}
            >
              <Trash2 size={16} />
              Remove reel
            </Button>
          </div>
        )}

        <div className="mt-8 flex gap-2 border-b border-accent-soft">
          <button
            type="button"
            onClick={() => setTab("upload")}
            className={`px-4 py-2 text-sm ${tab === "upload" ? "border-b-2 border-accent text-ink" : "text-ink-muted"}`}
          >
            Upload video
          </button>
          <button
            type="button"
            onClick={() => setTab("link")}
            className={`px-4 py-2 text-sm ${tab === "link" ? "border-b-2 border-accent text-ink" : "text-ink-muted"}`}
          >
            YouTube / Vimeo
          </button>
        </div>

        {tab === "upload" ? (
          <form className="mt-6 space-y-4" onSubmit={handleUpload}>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-accent-soft bg-surface/50 px-6 py-12 transition hover:border-accent">
              <Upload className="text-accent" size={32} />
              <span className="mt-3 text-sm text-ink">
                {file ? file.name : "MP4 or WebM, max 100MB"}
              </span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="sr-only"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  setError(null);
                }}
              />
            </label>
            <Button type="submit" disabled={uploading || !file}>
              {uploading ? "Uploading…" : "Upload intro reel"}
            </Button>
          </form>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleLink}>
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Video URL
              </span>
              <div className="relative mt-1">
                <Link2
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
                  size={18}
                />
                <input
                  name="external_url"
                  type="url"
                  placeholder="https://youtube.com/... or https://vimeo.com/..."
                  defaultValue={reel?.external_url ?? ""}
                  className="w-full rounded-xl border border-accent-soft bg-surface/80 py-3 pl-11 pr-4 text-ink outline-none focus:border-accent"
                />
              </div>
            </label>
            <Button type="submit" disabled={uploading}>
              {uploading ? "Saving…" : "Save link"}
            </Button>
          </form>
        )}
      </GlassPanel>
    </AppShell>
  );
}
