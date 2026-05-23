"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { API_URL } from "@/lib/utils";
import { setToken } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";

type Country = { id: number; code: string; name: string };
type Ethnicity = { id: number; slug: string; name: string };
type Timezone = { id: number; iana: string; label: string; offset: string };

export default function RegisterPage() {
  const [countries, setCountries] = useState<Country[]>([]);
  const [ethnicities, setEthnicities] = useState<Ethnicity[]>([]);
  const [timezones, setTimezones] = useState<Timezone[]>([]);
  const [loading, setLoading] = useState(true);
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
    }
  }

  if (success) {
    return (
      <GlassPanel className="max-w-md w-full p-10 text-center">
        <h1 className="font-display text-2xl text-ink">Welcome to {APP_NAME}</h1>
        <p className="mt-4 text-ink-muted">
          Your account was created. Sign in to complete your intro reel.
        </p>
        <Link href="/profile" className="mt-6 inline-block">
          <Button>Complete your profile</Button>
        </Link>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel className="max-w-lg w-full p-8 md:p-10">
      <h1 className="font-display text-3xl text-ink">Begin your introduction</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Already a member?{" "}
        <Link href="/login" className="text-accent hover:underline">
          Sign in
        </Link>
      </p>

      {error && (
        <p className="mt-4 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" name="first_name" required />
          <Field label="Last name" name="last_name" required />
        </div>
        <Field label="Email" name="email" type="email" required />
        <Field label="Password" name="password" type="password" required minLength={8} />
        <Field label="Confirm password" name="password_confirmation" type="password" required />

        <SelectField
          label="Country"
          name="country_code"
          required
          loading={loading}
          options={countries.map((c) => ({ value: c.code, label: c.name }))}
        />
        <SelectField
          label="Ethnicity"
          name="ethnicity_slug"
          required
          loading={loading}
          options={ethnicities.map((e) => ({ value: e.slug, label: e.name }))}
        />
        <SelectField
          label="Timezone"
          name="timezone"
          required
          loading={loading}
          options={timezones.map((t) => ({
            value: t.iana,
            label: `${t.label} (${t.offset})`,
          }))}
        />

        <Button type="submit" className="w-full mt-4" disabled={loading}>
          {loading ? "Loading…" : "Create account"}
        </Button>
      </form>
    </GlassPanel>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  minLength,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  minLength?: number;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
        {label}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        minLength={minLength}
        className="mt-1 w-full rounded-xl border border-accent-soft bg-surface/80 px-4 py-3 text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
      />
    </label>
  );
}

function SelectField({
  label,
  name,
  options,
  loading,
  required,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  loading?: boolean;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
        {label}
      </span>
      <select
        name={name}
        required={required}
        disabled={loading}
        defaultValue=""
        className="mt-1 w-full rounded-xl border border-accent-soft bg-surface/80 px-4 py-3 text-ink outline-none focus:border-accent disabled:opacity-50"
      >
        <option value="" disabled>
          {loading ? "Loading…" : "Select…"}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
