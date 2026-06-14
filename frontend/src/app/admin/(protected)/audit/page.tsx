"use client";

import { useEffect, useMemo, useState } from "react";
import { adminApi, type AuditLogRow } from "@/lib/admin-api";
import { Badge } from "@/components/admin/ui/badge";
import { Card } from "@/components/admin/ui/card";
import { Input } from "@/components/admin/ui/input";

export default function AdminAuditPage() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    adminApi
      .auditLogs()
      .then((r) => setLogs(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (log) =>
        log.action.toLowerCase().includes(q) ||
        (log.actor_label ?? log.actor_type).toLowerCase().includes(q) ||
        (log.resource_type ?? "").toLowerCase().includes(q) ||
        String(log.resource_id ?? "").includes(q),
    );
  }, [logs, query]);

  if (error) {
    return <p className="text-red-400">{error}</p>;
  }

  return (
    <div className="space-y-4">
      <Input
        type="search"
        placeholder="Filter by action, actor, or resource…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="max-w-md"
      />

      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900/80 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Resource</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filtered.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-3 text-slate-400">
                  {new Date(log.created_at).toLocaleString()}
                </td>
                <td className="px-4 py-3 text-white">
                  {log.actor_label ?? log.actor_type}
                </td>
                <td className="px-4 py-3">
                  <Badge variant="muted">{log.action}</Badge>
                </td>
                <td className="px-4 py-3 text-slate-400">
                  {log.resource_type}
                  {log.resource_id ? ` #${log.resource_id}` : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="p-4 text-sm text-slate-500">
            {query ? "No matching audit entries." : "No audit entries yet."}
          </p>
        )}
      </Card>
    </div>
  );
}
