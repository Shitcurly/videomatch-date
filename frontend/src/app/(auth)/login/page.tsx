"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { API_URL } from "@/lib/utils";
import { setToken } from "@/lib/auth";

function LoginForm() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/dashboard";
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);

    try {
      const res = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: "POST",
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
      if (data.token) setToken(data.token);
      window.location.href = redirect;
    } catch {
      setError("Network error. Is the API running?");
    }
  }

  return (
    <GlassPanel className="max-w-md w-full p-8 md:p-10">
      <h1 className="font-display text-3xl text-ink">Welcome back</h1>
      <p className="mt-2 text-sm text-ink-muted">
        New here?{" "}
        <Link href="/register" className="text-accent hover:underline">
          Create an account
        </Link>
      </p>

      {error && (
        <p className="mt-4 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Email
          </span>
          <input
            name="email"
            type="email"
            required
            className="mt-1 w-full rounded-xl border border-accent-soft bg-surface/80 px-4 py-3 text-ink outline-none focus:border-accent"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            Password
          </span>
          <input
            name="password"
            type="password"
            required
            className="mt-1 w-full rounded-xl border border-accent-soft bg-surface/80 px-4 py-3 text-ink outline-none focus:border-accent"
          />
        </label>
        <Button type="submit" className="w-full mt-2">
          Sign in
        </Button>
      </form>
    </GlassPanel>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<GlassPanel className="max-w-md w-full p-10">Loading…</GlassPanel>}>
      <LoginForm />
    </Suspense>
  );
}
