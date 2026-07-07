"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ArrowLeft, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import {
  AuthAlert,
  AuthButton,
  AuthField,
} from "@/components/auth/auth-primitives";
import { api, ApiError } from "@/lib/api";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const email = searchParams.get("email") ?? "";

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const linkValid = token !== "" && email !== "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      await api.resetPassword({
        token,
        email,
        password,
        password_confirmation: confirmation,
      });
      setDone(true);
      setTimeout(() => router.replace("/login?reset=success"), 1500);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <AuthCard center title="Password reset">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(138,171,142,0.15)] ring-1 ring-[rgba(138,171,142,0.4)]">
          <CheckCircle2 className="text-[#b8dcc0]" size={28} />
        </div>
        <p className="mt-6 text-sm text-[var(--auth-text-muted)]">
          Your password has been updated. Redirecting you to sign in…
        </p>
      </AuthCard>
    );
  }

  if (!linkValid) {
    return (
      <AuthCard
        center
        title="Invalid reset link"
        subtitle="This password reset link is incomplete or has expired."
      >
        <Link href="/forgot-password" className="mt-6 block">
          <AuthButton type="button">Request a new link</AuthButton>
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Choose a new password"
      subtitle={
        <>
          Resetting the password for{" "}
          <span className="text-[var(--auth-text)]">{email}</span>.
        </>
      }
    >
      {error && <AuthAlert message={error} />}

      <form className={error ? "mt-5 space-y-5" : "space-y-5"} onSubmit={handleSubmit}>
        <AuthField
          label="New password"
          name="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          icon={<Lock size={18} />}
        />
        <AuthField
          label="Confirm password"
          name="password_confirmation"
          type="password"
          required
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          autoComplete="new-password"
          icon={<Lock size={18} />}
        />
        <AuthButton type="submit" disabled={busy}>
          {busy ? "Saving…" : "Reset password"}
        </AuthButton>
      </form>

      <p className="mt-8 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-sm text-[var(--auth-text-muted)] hover:text-[var(--auth-accent)]"
        >
          <ArrowLeft size={16} />
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthCard center title="Loading…">
          <p className="text-sm text-[var(--auth-text-muted)]">One moment…</p>
        </AuthCard>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
