"use client";

import { useEffect, useState } from "react";
import { AuthButton, AuthField, AuthSection } from "@/components/auth/auth-primitives";
import { GlassPanel } from "@/components/ui/glass-panel";
import { isAuthenticated } from "@/lib/auth";

export function SetPasswordSettings({ embedded = false }: { embedded?: boolean }) {
  const [needsPassword, setNeedsPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      setLoading(false);
      return;
    }

    fetch(`/api/v1/auth/me`, {
      credentials: "include",
      headers: { Accept: "application/json" },
    })
      .then((res) => res.json())
      .then((data) => {
        setNeedsPassword(data.user?.has_password_login === false);
      })
      .catch(() => setError("Could not load account details."))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setBusy(true);

    const form = new FormData(e.currentTarget);

    try {
      const res = await fetch(`/api/v1/auth/password`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(Object.fromEntries(form.entries())),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.message ??
            Object.values(data.errors ?? {})
              .flat()
              .join(" ") ??
            "Could not save password.",
        );
        return;
      }
      setNeedsPassword(false);
      setSuccess(data.message ?? "Password saved.");
      e.currentTarget.reset();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return embedded ? <p className="text-sm text-ink-muted">Loading…</p> : null;
  }

  if (!needsPassword) {
    if (!embedded) return null;
    return (
      <div className="rounded-xl border border-accent-soft/60 bg-canvas/60 px-4 py-3 text-sm text-ink-muted">
        {success ?? "Your account already has email sign-in, or you only use Google."}
      </div>
    );
  }

  const body = (
    <>
      {!embedded && (
        <div className="mb-5">
          <h2 className="font-display text-xl text-ink">Email sign-in password</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Your account uses Google sign-in. Add a password if you also want to sign in with email.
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

      <form className="space-y-4" onSubmit={handleSubmit}>
        {embedded ? (
          <div className="space-y-4">
            <AuthField
              label="Password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
            <AuthField
              label="Confirm password"
              name="password_confirmation"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>
        ) : (
          <AuthSection title="Choose a password">
            <AuthField
              label="Password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
            <AuthField
              label="Confirm password"
              name="password_confirmation"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </AuthSection>
        )}
        <AuthButton type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save password"}
        </AuthButton>
      </form>
    </>
  );

  if (embedded) return <div>{body}</div>;

  return <GlassPanel className="mt-6 p-6 md:p-8">{body}</GlassPanel>;
}
