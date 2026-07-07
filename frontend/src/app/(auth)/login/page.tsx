"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Lock, Mail } from "lucide-react";
import { AuthCard } from "@/components/auth/auth-card";
import {
  AuthAlert,
  AuthButton,
  AuthDivider,
  AuthField,
  AuthLink,
} from "@/components/auth/auth-primitives";
import { SocialAuth } from "@/components/auth/social-auth";
import { markAuthed } from "@/lib/auth";
import { cn } from "@/lib/utils";

function LoginForm() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/dashboard";
  const verified = searchParams.get("verified");
  const reset = searchParams.get("reset");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const verifiedNotice =
    reset === "success"
      ? "Your password has been reset. Sign in with your new password."
      : verified === "success"
        ? "Your email is verified. You can sign in now."
        : verified === "invalid"
          ? "That verification link is invalid or has expired. Sign in to request a new one."
          : null;

  const noticeIsSuccess = reset === "success" || verified === "success";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(e.currentTarget);

    try {
      const res = await fetch(`/api/v1/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Invalid credentials");
        return;
      }
      markAuthed();
      window.location.href = redirect;
    } catch {
      setError("Network error. Is the API running?");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle={
        <>
          Continue your curated introductions. New here?{" "}
          <AuthLink href="/register">Create an account</AuthLink>
        </>
      }
    >
      <SocialAuth redirect={redirect} />
      <AuthDivider />

      {verifiedNotice && (
        <p
          role="status"
          className={cn(
            "mb-4 rounded-xl border px-3 py-2 text-center text-xs",
            noticeIsSuccess
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
              : "border-amber-500/30 bg-amber-500/10 text-amber-700",
          )}
        >
          {verifiedNotice}
        </p>
      )}

      {error && <AuthAlert message={error} />}

      <form className={cn("space-y-5", error && "mt-5")} onSubmit={handleSubmit}>
        <AuthField
          label="Email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          icon={<Mail size={18} />}
        />
        <div>
          <AuthField
            label="Password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            icon={<Lock size={18} />}
          />
          <div className="mt-2 text-right">
            <AuthLink href="/forgot-password" className="text-xs">
              Forgot password?
            </AuthLink>
          </div>
        </div>

        <AuthButton type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </AuthButton>
      </form>

      <p className="mt-6 text-center text-xs text-[var(--auth-text-muted)]">
        Prefer a one-time code?{" "}
        <AuthLink href="/login/otp">Sign in with email code</AuthLink>
      </p>

      <p className="mt-4 text-center text-[10px] text-[var(--auth-text-muted)]/80">
        Demo: <span className="font-mono text-[var(--auth-text)]">alex.demo@videomatch.test</span> /{" "}
        <span className="font-mono text-[var(--auth-text)]">password</span>
      </p>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthCard title="Welcome back">
          <p className="text-sm text-[var(--auth-text-muted)]">Loading…</p>
        </AuthCard>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
