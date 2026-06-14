"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { setAdminToken } from "@/lib/admin-auth";
import { AdminButton } from "@/components/admin/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { Input } from "@/components/admin/ui/input";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mfaToken, setMfaToken] = useState<string | null>(null);

  async function handlePasswordLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(e.currentTarget);

    try {
      const res = await adminApi.login(
        String(form.get("email")),
        String(form.get("password")),
      );
      if (res.mfa_required) {
        setMfaToken(res.mfa_token);
        return;
      }
      setAdminToken(res.token);
      router.replace("/admin/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleMfa(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!mfaToken) return;
    setError(null);
    setBusy(true);
    const code = new FormData(e.currentTarget).get("code");

    try {
      const res = await adminApi.verifyMfa(mfaToken, String(code));
      setAdminToken(res.token);
      router.replace("/admin/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid code");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            VideoMatch
          </p>
          <CardTitle className="text-2xl">
            {mfaToken ? "Two-factor code" : "Admin sign in"}
          </CardTitle>
          <p className="text-sm text-slate-400">
            {mfaToken
              ? "Enter the 6-digit code from your authenticator app."
              : "Operator access only. All actions are audited."}
          </p>
        </CardHeader>

        <CardContent>
          {error && (
            <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          {mfaToken ? (
            <form className="space-y-4" onSubmit={handleMfa}>
              <label className="block">
                <span className="text-xs font-medium text-slate-400">
                  Authentication code
                </span>
                <Input
                  name="code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoComplete="one-time-code"
                  className="mt-1 tracking-widest"
                  placeholder="000000"
                />
              </label>
              <AdminButton type="submit" disabled={busy} className="w-full">
                {busy ? "Verifying…" : "Verify"}
              </AdminButton>
              <button
                type="button"
                onClick={() => setMfaToken(null)}
                className="w-full text-center text-xs text-slate-500 hover:text-slate-300"
              >
                Back to sign in
              </button>
            </form>
          ) : (
            <form className="space-y-4" onSubmit={handlePasswordLogin}>
              <label className="block">
                <span className="text-xs font-medium text-slate-400">Email</span>
                <Input
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  className="mt-1"
                  placeholder="admin@videomatch.test"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-400">Password</span>
                <Input
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="mt-1"
                />
              </label>
              <AdminButton type="submit" disabled={busy} className="w-full">
                {busy ? "Signing in…" : "Sign in"}
              </AdminButton>
            </form>
          )}

          {!mfaToken && (
            <p className="mt-6 text-center text-xs text-slate-500">
              Demo: admin@videomatch.test / admin-password
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
