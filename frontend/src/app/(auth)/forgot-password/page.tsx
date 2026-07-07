"use client";

import { useState } from "react";
import { Mail, ArrowLeft } from "lucide-react";
import { AuthCard } from "@/components/auth/auth-card";
import {
  AuthAlert,
  AuthButton,
  AuthField,
} from "@/components/auth/auth-primitives";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.forgotPassword(email);
      setSent(true);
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

  if (sent) {
    return (
      <AuthCard
        center
        title="Check your email"
        subtitle={
          <>
            If an account exists for{" "}
            <span className="text-[var(--auth-text)]">{email}</span>, we sent reset
            instructions.
          </>
        }
      >
        <AuthAlert
          message="Didn't receive it? Check spam or wait a few minutes, then try again."
          variant="info"
        />
        <div className="mt-6 space-y-3">
          <AuthButton type="button" variant="ghost" onClick={() => setSent(false)}>
            Try another email
          </AuthButton>
          <Link href="/login" className="block">
            <AuthButton type="button">Back to sign in</AuthButton>
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter your email and we'll send a secure link to choose a new password."
    >
      {error && <AuthAlert message={error} />}

      <form className={error ? "mt-5 space-y-5" : "space-y-5"} onSubmit={handleSubmit}>
        <AuthField
          label="Email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          icon={<Mail size={18} />}
        />
        <AuthButton type="submit" disabled={busy}>
          {busy ? "Sending…" : "Send reset link"}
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
