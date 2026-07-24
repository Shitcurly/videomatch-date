"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import {
  AuthAlert,
  AuthButton,
  AuthField,
  AuthSection,
  AuthSelect,
} from "@/components/auth/auth-primitives";
import { isAuthenticated } from "@/lib/auth";
import { US_STATES } from "@/lib/us-states";
import { cn } from "@/lib/utils";

type Country = { id: number; code: string; name: string };
type Ethnicity = { id: number; slug: string; name: string };
type Timezone = { id: number; iana: string; label: string; offset: string };

function OnboardingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/dashboard";
  const [countries, setCountries] = useState<Country[]>([]);
  const [ethnicities, setEthnicities] = useState<Ethnicity[]>([]);
  const [timezones, setTimezones] = useState<Timezone[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace("/login");
      return;
    }

    Promise.all([
      fetch(`/api/v1/reference/countries`).then((r) => r.json()),
      fetch(`/api/v1/reference/ethnicities`).then((r) => r.json()),
      fetch(`/api/v1/reference/timezones`).then((r) => r.json()),
    ])
      .then(([c, e, t]) => {
        setCountries(c.data ?? []);
        setEthnicities(e.data ?? []);
        setTimezones(t.data ?? []);
      })
      .catch(() => setError("Could not load form options. Is the API running?"))
      .finally(() => setLoading(false));
  }, [router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(e.currentTarget);

    try {
      const res = await fetch(`/api/v1/auth/onboarding`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(Object.fromEntries(form.entries())),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          data.message ??
          Object.values(data.errors ?? {}).flat().join(" ") ??
          "Could not save your details";
        setError(msg);
        return;
      }
      window.location.href = redirect;
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      title="A few details about you"
      subtitle="Google sign-in is connected. Choose your country, ethnicity, and timezone. Optionally add your location and a password for email sign-in."
    >
      {error && <AuthAlert message={error} />}

      <form className={cn("space-y-4", error && "mt-5")} onSubmit={handleSubmit}>
        <AuthSection title="About you">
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

        <AuthSection title="Location (optional)">
          <AuthSelect
            label="State"
            name="state"
            loading={loading}
            options={US_STATES.map((s) => ({ value: s.value, label: s.label }))}
          />
          <AuthField
            label="City"
            name="city"
            autoComplete="address-level2"
            placeholder="City"
          />
          <AuthField
            label="Zip code"
            name="postal_code"
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="Zip code"
          />
        </AuthSection>

        <AuthSection title="Email sign-in (optional)">
          <AuthField
            label="Password"
            name="password"
            type="password"
            minLength={8}
            autoComplete="new-password"
            placeholder="At least 8 characters"
          />
          <AuthField
            label="Confirm password"
            name="password_confirmation"
            type="password"
            minLength={8}
            autoComplete="new-password"
          />
        </AuthSection>

        <AuthButton type="submit" disabled={loading || busy}>
          {busy ? "Saving…" : loading ? "Loading options…" : "Continue"}
        </AuthButton>
      </form>
    </AuthCard>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <AuthCard title="A few details about you">
          <p className="text-sm text-[var(--auth-text-muted)]">Loading…</p>
        </AuthCard>
      }
    >
      <OnboardingForm />
    </Suspense>
  );
}
