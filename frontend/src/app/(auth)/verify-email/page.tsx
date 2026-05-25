"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, RefreshCw, CheckCircle2 } from "lucide-react";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthAlert, AuthButton, AuthLink } from "@/components/auth/auth-primitives";

export default function VerifyEmailPage() {
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);

  async function resend() {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    setResent(true);
    setBusy(false);
    setTimeout(() => setResent(false), 5000);
  }

  if (verified) {
    return (
      <AuthCard center title="Email verified">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(138,171,142,0.15)] ring-1 ring-[rgba(138,171,142,0.4)]">
          <CheckCircle2 className="text-[#b8dcc0]" size={28} />
        </div>
        <p className="mt-6 text-sm text-[var(--auth-text-muted)]">
          You&apos;re all set. Continue building your profile and intro reel.
        </p>
        <Link href="/profile" className="mt-8 block">
          <AuthButton type="button">Go to profile</AuthButton>
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      center
      title="Verify your email"
      subtitle="We sent a confirmation link to your inbox. Tap the link to activate your account."
    >
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(196,165,116,0.12)] ring-1 ring-[var(--auth-border)]">
        <Mail className="text-[var(--auth-accent)]" size={26} />
      </div>

      {resent && (
        <AuthAlert message="A new verification email has been sent." variant="success" />
      )}

      <div className="mt-8 space-y-3">
        <AuthButton type="button" variant="ghost" disabled={busy} onClick={resend}>
          <RefreshCw size={16} className={busy ? "mr-2 animate-spin" : "mr-2"} />
          {busy ? "Sending…" : "Resend verification email"}
        </AuthButton>

        <AuthButton type="button" onClick={() => setVerified(true)}>
          I&apos;ve verified — continue
        </AuthButton>
      </div>

      <p className="mt-8 text-xs text-[var(--auth-text-muted)]">
        Wrong email?{" "}
        <AuthLink href="/register">Register again</AuthLink>
        {" · "}
        <AuthLink href="/login">Sign in</AuthLink>
      </p>
    </AuthCard>
  );
}
