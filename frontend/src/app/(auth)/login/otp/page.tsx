"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { AuthCard } from "@/components/auth/auth-card";
import {
  AuthAlert,
  AuthButton,
  AuthInput,
  AuthLink,
  AuthLabel,
} from "@/components/auth/auth-primitives";
import { OtpInput, OTP_LENGTH } from "@/components/auth/otp-input";
import { api, ApiError } from "@/lib/api";
import { markAuthed } from "@/lib/auth";
import { cn } from "@/lib/utils";

type Step = "email" | "code";

export default function LoginOtpPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await api.requestOtp(email);
      setStep("code");
      setCode("");
      setInfo("If your email is registered, a verification code has been sent.");
      setCooldown(60);
      const t = setInterval(() => {
        setCooldown((s) => {
          if (s <= 1) {
            clearInterval(t);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not send code. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== OTP_LENGTH) {
      setError(`Enter the ${OTP_LENGTH}-digit code.`);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await api.verifyOtp(email, code);
      markAuthed();
      router.replace(res.needs_onboarding ? "/onboarding" : "/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not verify code. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title={step === "email" ? "Sign in with code" : "Check your email"}
      subtitle={
        step === "email" ? (
          <>
            We&apos;ll send a one-time code. Or{" "}
            <AuthLink href="/login">use password</AuthLink>
          </>
        ) : (
          <>
            Code sent to <span className="text-[var(--auth-text)]">{email}</span>
          </>
        )
      }
    >
      {error && <AuthAlert message={error} />}
      {info && !error && <AuthAlert message={info} variant="info" />}

      {step === "email" ? (
        <form className={cn("space-y-5", (error || info) && "mt-5")} onSubmit={sendCode}>
          <label className="block">
            <AuthLabel>Email</AuthLabel>
            <AuthInput
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              icon={<Mail size={18} />}
            />
          </label>
          <AuthButton type="submit" disabled={busy}>
            {busy ? "Sending…" : "Send verification code"}
          </AuthButton>
        </form>
      ) : (
        <form className={cn("space-y-6", (error || info) && "mt-5")} onSubmit={verifyCode}>
          <button
            type="button"
            className="text-xs text-[var(--auth-accent)] hover:underline"
            onClick={() => {
              setStep("email");
              setCode("");
              setError(null);
            }}
          >
            Change email
          </button>

          <OtpInput value={code} onChange={setCode} disabled={busy} error={Boolean(error)} />

          <AuthButton type="submit" disabled={busy || code.length !== OTP_LENGTH}>
            {busy ? "Verifying…" : "Continue"}
          </AuthButton>

          <p className="text-center text-sm text-[var(--auth-text-muted)]">
            Didn&apos;t get it?{" "}
            <button
              type="button"
              disabled={cooldown > 0 || busy}
              className="auth-link font-medium disabled:opacity-50"
              onClick={() => sendCode({ preventDefault: () => {} } as React.FormEvent)}
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </p>
        </form>
      )}

      <p className="mt-6 text-center text-xs text-[var(--auth-text-muted)]">
        <Link href="/login" className="auth-link">
          ← Back to password sign in
        </Link>
      </p>
    </AuthCard>
  );
}
