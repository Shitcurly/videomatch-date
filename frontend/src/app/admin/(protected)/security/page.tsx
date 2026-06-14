"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";
import { AdminButton } from "@/components/admin/ui/button";
import { Badge } from "@/components/admin/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { Input } from "@/components/admin/ui/input";

export default function AdminSecurityPage() {
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [setupSecret, setSetupSecret] = useState<string | null>(null);
  const [setupUri, setSetupUri] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi.me().then((r) => setTotpEnabled(!!r.admin.totp_enabled));
  }, []);

  async function startSetup() {
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await adminApi.mfaSetup();
      setSetupSecret(res.secret);
      setSetupUri(res.provisioning_uri);
      setTotpEnabled(res.totp_enabled);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Setup failed");
    } finally {
      setBusy(false);
    }
  }

  async function enableMfa() {
    setBusy(true);
    setError(null);
    try {
      await adminApi.enableMfa(code);
      setMessage("Two-factor authentication enabled.");
      setTotpEnabled(true);
      setSetupSecret(null);
      setCode("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid code");
    } finally {
      setBusy(false);
    }
  }

  async function disableMfa() {
    setBusy(true);
    setError(null);
    try {
      await adminApi.disableMfa(code);
      setMessage("Two-factor authentication disabled.");
      setTotpEnabled(false);
      setCode("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid code");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>Two-factor authentication</CardTitle>
          <p className="text-sm text-slate-400">
            Protect admin accounts with a TOTP authenticator app (Google Authenticator,
            1Password, etc.).
          </p>
          <div className="mt-2">
            <Badge variant={totpEnabled ? "success" : "warning"}>
              {totpEnabled ? "Enabled" : "Disabled"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {message && <p className="text-sm text-emerald-400">{message}</p>}
          {error && <p className="text-sm text-red-400">{error}</p>}

          {!totpEnabled && !setupSecret && (
            <AdminButton size="sm" disabled={busy} onClick={() => void startSetup()}>
              Set up 2FA
            </AdminButton>
          )}

          {setupSecret && (
            <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950 p-4">
              <p className="text-xs text-slate-500">Manual entry secret</p>
              <p className="break-all font-mono text-sm text-white">{setupSecret}</p>
              {setupUri && (
                <p className="break-all text-xs text-slate-500">{setupUri}</p>
              )}
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-digit code"
                maxLength={6}
                inputMode="numeric"
              />
              <AdminButton
                size="sm"
                disabled={busy || code.length !== 6}
                onClick={() => void enableMfa()}
              >
                Confirm & enable
              </AdminButton>
            </div>
          )}

          {totpEnabled && (
            <div className="space-y-3">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="6-digit code to disable"
                maxLength={6}
                inputMode="numeric"
              />
              <AdminButton
                size="sm"
                variant="secondary"
                disabled={busy || code.length !== 6}
                onClick={() => void disableMfa()}
              >
                Disable 2FA
              </AdminButton>
            </div>
          )}
        </CardContent>

        <CardFooter>
          <p className="text-xs text-slate-500">
            MFA is required for production admin access when enabled on your account.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
