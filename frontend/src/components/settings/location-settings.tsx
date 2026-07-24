"use client";

import { useEffect, useMemo, useState } from "react";
import { GlassPanel } from "@/components/ui/glass-panel";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { api, ApiError } from "@/lib/api";
import { US_STATES } from "@/lib/us-states";

const fieldClass =
  "h-10 w-full rounded-xl border border-accent-soft/70 bg-input px-3 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/40";

export function LocationSettings({ embedded = false }: { embedded?: boolean }) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [timezones, setTimezones] = useState<
    Array<{ iana: string; label: string; offset: string }>
  >([]);

  const [timezone, setTimezone] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");

  useEffect(() => {
    Promise.all([api.getProfile(), api.getTimezones().catch(() => ({ data: [] }))])
      .then(([profileRes, tzRes]) => {
        const user = profileRes.data.user;
        setTimezone(user.timezone ?? "");
        setState(user.state ?? "");
        setCity(user.city ?? "");
        setPostalCode(user.postal_code ?? "");
        setTimezones(tzRes.data);
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const timezoneOptions = useMemo(
    () => [
      { value: "", label: "Select timezone" },
      ...timezones.map((t) => ({
        value: t.iana,
        label: `${t.label} (${t.offset})`,
      })),
    ],
    [timezones],
  );

  const stateOptions = useMemo(
    () => [{ value: "", label: "Select state" }, ...US_STATES],
    [],
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setBusy(true);
    try {
      await api.updateLocation({
        timezone: timezone || null,
        state: state || null,
        city: city || null,
        postal_code: postalCode || null,
      });
      setSuccess("Location saved. Event room filters can use these details.");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not save location. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  const body = (
    <>
      {!embedded && (
        <div className="mb-5">
          <h2 className="font-display text-xl text-ink">Location</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Used in themed event rooms so others can find people near them by
            timezone, state, city, or zip.
          </p>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-ink-muted">Loading…</p>
      ) : (
        <form className="space-y-4" onSubmit={(e) => void handleSave(e)}>
          {error && (
            <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="rounded-xl bg-accent-soft/40 px-3 py-2 text-sm text-ink">
              {success}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs sm:col-span-2">
              <span className="mb-1.5 block font-medium text-ink-muted">Timezone</span>
              <Select
                size="sm"
                value={timezone}
                onChange={setTimezone}
                options={timezoneOptions}
                aria-label="Timezone"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-ink-muted">State</span>
              <Select
                size="sm"
                value={state}
                onChange={setState}
                options={stateOptions}
                aria-label="State"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-ink-muted">City</span>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={fieldClass}
                autoComplete="address-level2"
                placeholder="City"
              />
            </label>
            <label className="block text-xs sm:col-span-2 sm:max-w-xs">
              <span className="mb-1.5 block font-medium text-ink-muted">Zip code</span>
              <input
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className={fieldClass}
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="Zip code"
              />
            </label>
          </div>

          <Button type="submit" size="sm" disabled={busy}>
            {busy ? "Saving…" : "Save location"}
          </Button>
        </form>
      )}
    </>
  );

  if (embedded) return <div>{body}</div>;

  return <GlassPanel className="mt-6 p-6 md:p-8">{body}</GlassPanel>;
}
