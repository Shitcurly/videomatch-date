"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type ModerationCaseRow } from "@/lib/admin-api";
import { AdminButton } from "@/components/admin/ui/button";
import {
  Badge,
  caseStatusBadgeVariant,
  priorityBadgeVariant,
} from "@/components/admin/ui/badge";
import { Card } from "@/components/admin/ui/card";
import { Select } from "@/components/admin/ui/input";

export default function AdminCasesPage() {
  const [cases, setCases] = useState<ModerationCaseRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("open");
  const [busyId, setBusyId] = useState<number | null>(null);

  function load() {
    adminApi
      .listCases({ status })
      .then((r) => setCases(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }

  useEffect(() => {
    load();
  }, [status]);

  async function escalate(id: number) {
    setBusyId(id);
    setError(null);
    try {
      await adminApi.escalateCase(id);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Escalation failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-slate-400">Unified moderation cases</p>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">Open</option>
          <option value="in_review">In review</option>
          <option value="escalated">Escalated</option>
          <option value="actioned">Actioned</option>
          <option value="dismissed">Dismissed</option>
        </Select>
        <Link href="/admin/moderation" className="text-sm text-sky-400 hover:underline">
          Reports queue →
        </Link>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {cases.length === 0 ? (
        <Card className="p-6">
          <p className="text-slate-400">No cases in this status.</p>
        </Card>
      ) : (
        <Card className="divide-y divide-slate-800">
          {cases.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-start justify-between gap-3 px-4 py-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-white">{c.case_number}</p>
                  <Badge variant={priorityBadgeVariant(c.priority)}>{c.priority}</Badge>
                  <Badge variant={caseStatusBadgeVariant(c.status)}>
                    {c.status.replace("_", " ")}
                  </Badge>
                  {c.sla_breached && <Badge variant="danger">SLA breach</Badge>}
                </div>
                <p className="mt-1 text-sm text-slate-300">{c.summary}</p>
                {c.sla_due_at && (
                  <p className="mt-1 text-xs text-slate-500">
                    SLA due {new Date(c.sla_due_at).toLocaleString()}
                  </p>
                )}
                {c.subject && (
                  <Link
                    href={`/admin/users/${c.subject.id}`}
                    className="mt-1 inline-block text-sm text-sky-400 hover:underline"
                  >
                    {c.subject.name}
                  </Link>
                )}
              </div>
              {c.status !== "actioned" && c.status !== "dismissed" && (
                <AdminButton
                  size="sm"
                  variant="secondary"
                  disabled={busyId === c.id}
                  onClick={() => void escalate(c.id)}
                >
                  Escalate
                </AdminButton>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
