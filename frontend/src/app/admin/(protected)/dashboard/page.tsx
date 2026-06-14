"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type DashboardOverview, type KpiRollup } from "@/lib/admin-api";
import { Badge } from "@/components/admin/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/admin/ui/card";

function StatCard({
  label,
  value,
  href,
}: {
  label: string;
  value: number;
  href?: string;
}) {
  const inner = (
    <Card className="transition-opacity hover:opacity-90">
      <CardContent className="p-5">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
          {label}
        </p>
        <p className="mt-2 text-3xl font-semibold text-white">{value}</p>
      </CardContent>
    </Card>
  );

  if (href) {
    return <Link href={href}>{inner}</Link>;
  }

  return inner;
}

function RollupCard({ label, rollup }: { label: string; rollup: KpiRollup }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium text-slate-300">
          {label} · {rollup.date}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-slate-500">DAU</dt>
            <dd className="font-medium text-white">{rollup.active_users}</dd>
          </div>
          <div>
            <dt className="text-slate-500">New users</dt>
            <dd className="font-medium text-white">{rollup.new_users}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Matches</dt>
            <dd className="font-medium text-white">{rollup.matches_created}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Messages</dt>
            <dd className="font-medium text-white">{rollup.messages_sent}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Revenue</dt>
            <dd className="font-medium text-white">
              ${(rollup.revenue_cents / 100).toFixed(2)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Reports</dt>
            <dd className="font-medium text-white">{rollup.reports_created}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .overview()
      .then((r) => setData(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, []);

  if (error) {
    return <p className="text-red-400">{error}</p>;
  }

  if (!data) {
    return <p className="text-slate-400">Loading overview…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-slate-400">
          Daily operations snapshot. Press{" "}
          <kbd className="rounded border border-slate-700 px-1.5 py-0.5 text-xs">⌘K</kbd> to jump
          anywhere.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Open reports" value={data.open_reports} href="/admin/moderation" />
          <StatCard label="Open appeals" value={data.open_appeals} href="/admin/appeals" />
          <StatCard
            label="Pending media"
            value={data.pending_media_reviews}
            href="/admin/moderation/photos"
          />
          <StatCard label="Reports today" value={data.reports_today} href="/admin/moderation" />
          <StatCard label="New users today" value={data.new_users_today} href="/admin/users" />
          <StatCard
            label="Suspended"
            value={data.suspended_users}
            href="/admin/users?status=suspended"
          />
          <StatCard
            label="Banned"
            value={data.banned_users}
            href="/admin/users?status=banned"
          />
          <StatCard
            label="Shadowbanned"
            value={data.shadowbanned_users}
            href="/admin/users?status=shadowbanned"
          />
          <StatCard
            label="SLA breaches"
            value={data.sla_breaches}
            href="/admin/moderation/cases?status=open"
          />
          <StatCard
            label="Support tickets"
            value={data.open_support_tickets}
            href="/admin/support/tickets"
          />
          <StatCard
            label="AI flags"
            value={data.open_ai_flags}
            href="/admin/moderation/ai"
          />
          <StatCard
            label="Fraud clusters"
            value={data.fraud_ip_clusters}
            href="/admin/fraud"
          />
        </div>
      </div>

      {data.recent_activity.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-slate-300">Recent activity</h2>
          <Card className="mt-4 divide-y divide-slate-800">
            {data.recent_activity.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <div>
                  <Badge variant="muted">{item.action}</Badge>
                  <span className="ml-2 text-slate-400">
                    {item.resource_type}
                    {item.resource_id ? ` #${item.resource_id}` : ""}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {item.actor_label ?? "system"} ·{" "}
                  {new Date(item.created_at).toLocaleString()}
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {(data.rollup.yesterday || data.rollup.today) && (
        <div>
          <h2 className="text-sm font-medium text-slate-300">KPI rollups</h2>
          <p className="mt-1 text-xs text-slate-500">
            Run <code className="text-slate-400">php artisan admin:rollup-kpis</code> to refresh.
          </p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {data.rollup.yesterday && (
              <RollupCard label="Yesterday" rollup={data.rollup.yesterday} />
            )}
            {data.rollup.today && (
              <RollupCard label="Today" rollup={data.rollup.today} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
