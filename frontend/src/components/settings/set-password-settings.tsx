"use client";

import { useEffect, useState } from "react";
import { AuthButton, AuthField, AuthSection } from "@/components/auth/auth-primitives";
import { GlassPanel } from "@/components/ui/glass-panel";
import { API_URL } from "@/lib/utils";
import { getToken } from "@/lib/auth";

export function SetPasswordSettings() {
  const [needsPassword, setNeedsPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    fetch(`${API_URL}/api/v1/auth/me`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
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
    const token = getToken();

    try {
      const res = await fetch(`${API_URL}/api/v1/auth/password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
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

  if (loading || !needsPassword) {
    return null;
  }

  return (
    <GlassPanel className="mt-6 p-6 md:p-8">
      <div className="mb-5">
        <h2 className="font-display text-xl text-ink">Email sign-in password</h2>
        <p className="mt-2 text-sm text-ink-muted">
          Your account uses Google sign-in. Add a password if you also want to sign in with email.
        </p>
      </div>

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
        <AuthButton type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save password"}
        </AuthButton>
      </form>
    </GlassPanel>
  );
}
