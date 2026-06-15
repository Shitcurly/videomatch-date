"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import {
  AuthAlert,
  AuthButton,
  AuthDivider,
  AuthField,
  AuthLink,
  AuthSection,
  AuthSelect,
} from "@/components/auth/auth-primitives";
import { SocialAuth } from "@/components/auth/social-auth";
import { API_URL } from "@/lib/utils";
import { setToken } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

type Country = { id: number; code: string; name: string };
type Ethnicity = { id: number; slug: string; name: string };
type Timezone = { id: number; iana: string; label: string; offset: string };

export default function RegisterPage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [ethnicities, setEthnicities] = useState<Ethnicity[]>([]);
  const [timezones, setTimezones] = useState<Timezone[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`${API_URL}/api/v1/reference/countries`).then((r) => r.json()),
      fetch(`${API_URL}/api/v1/reference/ethnicities`).then((r) => r.json()),
      fetch(`${API_URL}/api/v1/reference/timezones`).then((r) => r.json()),
    ])
      .then(([c, e, t]) => {
        setCountries(c.data ?? []);
        setEthnicities(e.data ?? []);
        setTimezones(t.data ?? []);
      })
      .catch(() => setError("Could not load form options. Is the API running?"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries());

    try {
      const res = await fetch(`${API_URL}/api/v1/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          data.message ??
          Object.values(data.errors ?? {}).flat().join(" ") ??
          "Registration failed";
        setError(msg);
        return;
      }
      if (data.token) setToken(data.token);
      setSuccess(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (success) {
    return (
      <AuthCard
        center
        title={`Welcome to ${APP_NAME}`}
        subtitle="Your account is ready. Verify your email, then complete your intro reel."
      >
        <AuthAlert
          message="We've sent a confirmation link to your inbox. You can continue while you verify."
          variant="success"
        />
        <div className="mt-6 space-y-3">
          <Link href="/verify-email" className="block">
            <AuthButton type="button">Open verification screen</AuthButton>
          </Link>
          <Link href="/profile" className="block">
            <AuthButton type="button" variant="ghost">
              Complete your profile
            </AuthButton>
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      wide
      compact
      noMotion
      title="Begin your introduction"
      subtitle={
        <>
          Join a curated video-first community. Already a member?{" "}
          <AuthLink href="/login">Sign in</AuthLink>
        </>
      }
    >
      <SocialAuth redirect="/profile" />
      <AuthDivider label="or register with email" compact />

      {error && <AuthAlert message={error} />}

      <form className={cn("space-y-2.5", error && "mt-3")} onSubmit={handleSubmit}>
        <AuthSection title="Account" compact>
          <div className="grid gap-3 sm:grid-cols-2">
            <AuthField label="First name" name="first_name" required autoComplete="given-name" />
            <AuthField label="Last name" name="last_name" required autoComplete="family-name" />
          </div>
          <AuthField
            label="Email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
          <div className="grid gap-3 sm:grid-cols-2">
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
              autoComplete="new-password"
            />
          </div>
        </AuthSection>

        <AuthSection title="About you" compact>
          <div className="grid gap-3 sm:grid-cols-2">
            <AuthSelect
              label="Country"
              name="country_code"
              required
              loading={loading}
              options={countries.map((c) => ({ value: c.code, label: c.name }))}
            />
            <AuthSelect
              label="Ethnicity"
              name="ethnicity_slug"
              required
              loading={loading}
              options={ethnicities.map((e) => ({ value: e.slug, label: e.name }))}
            />
          </div>
          <AuthSelect
            label="Timezone"
            name="timezone"
            required
            loading={loading}
            options={timezones.map((t) => ({
              value: t.iana,
              label: `${t.label} (${t.offset})`,
            }))}
          />
        </AuthSection>

        <AuthButton type="submit" disabled={loading || busy}>
          {busy ? "Creating account…" : loading ? "Loading options…" : "Create account"}
        </AuthButton>

        <p className="text-center text-[11px] leading-snug text-[var(--auth-text-muted)]">
          By continuing, you agree to our community guidelines and authentic presence standards.
        </p>
      </form>
    </AuthCard>
  );
}
