"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { adminApi, type AdminUserDetail } from "@/lib/admin-api";
import { AdminButton } from "@/components/admin/ui/button";
import { Badge, riskBandBadgeVariant, userStatusBadgeVariant } from "@/components/admin/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { Textarea } from "@/components/admin/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/admin/ui/tabs";

export default function AdminUserDetailPage() {
  const params = useParams();
  const id = Number(params.id);
  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [tab, setTab] = useState("overview");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    adminApi
      .getUser(id)
      .then((r) => setUser(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [id]);

  async function updateStatus(
    status: "active" | "suspended" | "banned" | "shadowbanned",
  ) {
    if (!user) return;
    setBusy(true);
    setError(null);
    try {
      await adminApi.updateUserStatus(user.id, {
        status,
        reason: reason || undefined,
      });
      const refreshed = await adminApi.getUser(user.id);
      setUser(refreshed.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  if (!user) {
    return <p className="text-slate-400">{error ?? "Loading user…"}</p>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href="/admin/users" className="text-sm text-sky-400 hover:underline">
        ← Back to users
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="text-xl">{user.name}</CardTitle>
              <p className="text-sm text-slate-400">{user.email}</p>
              <div className="mt-2">
                <Badge variant={userStatusBadgeVariant(user.status)}>{user.status}</Badge>
              </div>
              {user.status_reason && (
                <p className="mt-2 text-sm text-slate-500">{user.status_reason}</p>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Joined {new Date(user.created_at).toLocaleDateString()}
            </p>
          </div>
        </CardHeader>

        <CardContent>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="sessions">Sessions</TabsTrigger>
              <TabsTrigger value="payments">Payments</TabsTrigger>
              <TabsTrigger value="reports">Reports</TabsTrigger>
              <TabsTrigger value="fraud">Fraud links</TabsTrigger>
              <TabsTrigger value="verification">Verification</TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <div className="mb-4 rounded-lg border border-slate-800 bg-slate-950 p-4">
                <p className="text-xs uppercase text-slate-500">Risk assessment</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge variant={riskBandBadgeVariant(user.risk.band)}>
                    {user.risk.band} · {user.risk.score}/100
                  </Badge>
                </div>
                {user.risk.signals.length > 0 && (
                  <ul className="mt-2 list-inside list-disc text-sm text-slate-400">
                    {user.risk.signals.map((signal) => (
                      <li key={signal}>{signal}</li>
                    ))}
                  </ul>
                )}
              </div>
              {user.profile && (
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs uppercase text-slate-500">Profile</p>
                  {user.profile.headline && (
                    <p className="mt-1 text-sm text-white">{user.profile.headline}</p>
                  )}
                  {user.profile.bio && (
                    <p className="mt-2 text-sm text-slate-300">{user.profile.bio}</p>
                  )}
                </div>
              )}
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-slate-500">Reports received</dt>
                  <dd className="text-white">{user.stats.reports_received}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Reports filed</dt>
                  <dd className="text-white">{user.stats.reports_filed}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Blocks received</dt>
                  <dd className="text-white">{user.stats.blocks_received}</dd>
                </div>
              </dl>
            </TabsContent>

            <TabsContent value="sessions">
              <div className="space-y-4">
                <div>
                  <p className="text-xs uppercase text-slate-500">Active sessions</p>
                  {user.sessions.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-400">No active sessions.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-slate-800 rounded-lg border border-slate-800">
                      {user.sessions.map((s) => (
                        <li key={s.id} className="px-3 py-2 text-sm">
                          <p className="text-white">{s.device_name}</p>
                          <p className="text-xs text-slate-500">
                            Last used{" "}
                            {s.last_used_at
                              ? new Date(s.last_used_at).toLocaleString()
                              : "never"}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <p className="text-xs uppercase text-slate-500">Login history</p>
                  {user.login_history.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-400">No login events yet.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-slate-800 rounded-lg border border-slate-800">
                      {user.login_history.map((e) => (
                        <li key={e.id} className="px-3 py-2 text-sm">
                          <p className="text-white">{e.device_name ?? "Unknown device"}</p>
                          <p className="text-xs text-slate-500">
                            {e.ip_address ?? "—"} ·{" "}
                            {new Date(e.logged_in_at).toLocaleString()}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="payments">
              {user.bookings.length === 0 ? (
                <p className="text-sm text-slate-400">No themed event bookings.</p>
              ) : (
                <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800">
                  {user.bookings.map((b) => (
                    <li key={b.id} className="flex justify-between px-3 py-2 text-sm">
                      <div>
                        <p className="text-white">{b.themed_event_title ?? `Booking #${b.id}`}</p>
                        <p className="text-xs capitalize text-slate-500">{b.status}</p>
                      </div>
                      <p className="text-slate-300">
                        {(b.amount_cents / 100).toFixed(2)} {b.currency.toUpperCase()}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>

            <TabsContent value="reports">
              {user.reports_received_list.length === 0 ? (
                <p className="text-sm text-slate-400">No reports against this user.</p>
              ) : (
                <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800">
                  {user.reports_received_list.map((r) => (
                    <li key={r.id} className="px-3 py-2 text-sm">
                      <Link
                        href="/admin/moderation"
                        className="text-sky-400 hover:underline"
                      >
                        #{r.id} · {r.reason}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {r.priority} · {r.status} · by {r.reporter_name ?? "unknown"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>

            <TabsContent value="fraud">
              {user.fraud_links.length === 0 ? (
                <p className="text-sm text-slate-400">No linked accounts from shared login IPs.</p>
              ) : (
                <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800">
                  {user.fraud_links.map((link) => (
                    <li key={link.user_id} className="px-3 py-2 text-sm">
                      <Link href={`/admin/users/${link.user_id}`} className="text-sky-400 hover:underline">
                        {link.name}
                      </Link>
                      <span className="ml-2 text-slate-500">{link.email}</span>
                      <p className="mt-1 text-xs text-slate-500">
                        Strength {link.link_strength} · IPs: {link.shared_ips.join(", ")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>

            <TabsContent value="verification">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <dt className="text-slate-500">Avatar review</dt>
                  <dd className="mt-1 capitalize text-white">
                    {user.verification.avatar_status}
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
                  <dt className="text-slate-500">Intro reel review</dt>
                  <dd className="mt-1 capitalize text-white">
                    {user.verification.intro_reel_status}
                  </dd>
                </div>
                <Link
                  href="/admin/moderation/photos"
                  className="text-sm text-sky-400 hover:underline sm:col-span-2"
                >
                  Open verification queue →
                </Link>
              </dl>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Moderation actions</CardTitle>
          <p className="text-xs text-slate-500">
            Shadowban hides the user from discover without blocking login.
          </p>
        </CardHeader>
        <CardContent>
          <label className="block">
            <span className="text-xs text-slate-500">
              Reason (recommended for restrict actions)
            </span>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              className="mt-1"
            />
          </label>
          {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        </CardContent>
        <CardFooter className="flex flex-wrap gap-2">
          <AdminButton size="sm" disabled={busy} onClick={() => void updateStatus("active")}>
            Restore active
          </AdminButton>
          <AdminButton
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => void updateStatus("shadowbanned")}
          >
            Shadowban
          </AdminButton>
          <AdminButton
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => void updateStatus("suspended")}
          >
            Suspend
          </AdminButton>
          <AdminButton
            size="sm"
            variant="destructive"
            disabled={busy}
            onClick={() => void updateStatus("banned")}
          >
            Ban permanently
          </AdminButton>
        </CardFooter>
      </Card>
    </div>
  );
}
