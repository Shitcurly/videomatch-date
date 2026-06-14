"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type ReportMessage, type SafetyReportRow } from "@/lib/admin-api";
import { AdminButton } from "@/components/admin/ui/button";
import { Badge, priorityBadgeVariant } from "@/components/admin/ui/badge";
import { Card, CardContent } from "@/components/admin/ui/card";
import { Select, Textarea } from "@/components/admin/ui/input";
import { cn } from "@/lib/utils";
import { useQueueKeyboard } from "@/hooks/use-queue-keyboard";

const STATUS_OPTIONS = ["open", "reviewed", "actioned", "dismissed"] as const;
const PRIORITY_OPTIONS = ["P0", "P1", "P2", "P3"] as const;

export default function AdminModerationPage() {
  const [reports, setReports] = useState<SafetyReportRow[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState("open");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ReportMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const selected = reports.find((r) => r.id === selectedId) ?? null;

  useQueueKeyboard(reports, selectedId, setSelectedId);

  const loadReports = useCallback(() => {
    adminApi
      .listReports({
        status: statusFilter,
        priority: priorityFilter || undefined,
      })
      .then((r) => {
        setReports(r.data);
        if (r.data.length > 0 && !r.data.some((x) => x.id === selectedId)) {
          setSelectedId(r.data[0].id);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [statusFilter, priorityFilter, selectedId]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    if (selected) {
      setNotes(selected.internal_notes ?? "");
    }
  }, [selected]);

  useEffect(() => {
    if (!selected?.conversation_id) {
      setMessages([]);
      return;
    }
    setLoadingMessages(true);
    adminApi
      .getReportMessages(selected.id)
      .then((r) => setMessages(r.data))
      .catch(() => setMessages([]))
      .finally(() => setLoadingMessages(false));
  }, [selected?.id, selected?.conversation_id]);

  async function updateStatus(status: SafetyReportRow["status"]) {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.updateReport(selected.id, {
        status,
        internal_notes: notes || null,
      });
      setReports((prev) =>
        prev.map((r) => (r.id === selected.id ? res.data : r)),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function assignToMe() {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await adminApi.assignReport(selected.id);
      setReports((prev) =>
        prev.map((r) => (r.id === selected.id ? res.data : r)),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Assign failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col gap-3">
      <p className="text-xs text-slate-500">
        Queue shortcuts: <kbd className="rounded border border-slate-700 px-1">j</kbd> next ·{" "}
        <kbd className="rounded border border-slate-700 px-1">k</kbd> previous
      </p>
      <div className="flex min-h-0 flex-1 gap-4">
      <Card className="flex w-full max-w-xl flex-col overflow-hidden">
        <div className="flex flex-wrap gap-2 border-b border-slate-800 p-3">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">All priorities</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex-1 overflow-y-auto">
          {reports.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">No reports in this queue.</p>
          ) : (
            reports.map((report) => (
              <button
                key={report.id}
                type="button"
                onClick={() => setSelectedId(report.id)}
                className={cn(
                  "w-full border-b border-slate-800 px-4 py-3 text-left transition-colors",
                  selectedId === report.id ? "bg-slate-800" : "hover:bg-slate-800/50",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white">
                    #{report.id} · {report.reason}
                  </span>
                  <Badge variant={priorityBadgeVariant(report.priority)}>
                    {report.priority}
                  </Badge>
                  {report.sla_breached && (
                    <Badge variant="danger">SLA</Badge>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {report.reported?.name} · {new Date(report.created_at).toLocaleString()}
                </p>
              </button>
            ))
          )}
        </div>
      </Card>

      <Card className="flex min-w-0 flex-1 flex-col">
        <CardContent className="flex-1 p-5">
        {!selected ? (
          <p className="text-slate-500">Select a report to review.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Report #{selected.id}
                </h2>
                <p className="text-sm text-slate-400">
                  {selected.reason} · {selected.status}
                  {selected.case_number && (
                    <span className="ml-2 text-slate-500">{selected.case_number}</span>
                  )}
                </p>
                {selected.sla_due_at && (
                  <p
                    className={cn(
                      "mt-1 text-xs",
                      selected.sla_breached ? "text-red-400" : "text-slate-500",
                    )}
                  >
                    SLA due {new Date(selected.sla_due_at).toLocaleString()}
                    {selected.sla_breached ? " · breached" : ""}
                  </p>
                )}
              </div>
              {selected.assigned_admin ? (
                <p className="text-xs text-slate-500">
                  Assigned: {selected.assigned_admin.name}
                </p>
              ) : (
                <AdminButton
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void assignToMe()}
                >
                  Assign to me
                </AdminButton>
              )}
            </div>

            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Reporter</dt>
                <dd className="text-white">
                  {selected.reporter?.name}{" "}
                  <span className="text-slate-500">({selected.reporter?.email})</span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Reported user</dt>
                <dd>
                  <Link
                    href={`/admin/users/${selected.reported?.id}`}
                    className="text-sky-400 hover:underline"
                  >
                    {selected.reported?.name}
                  </Link>{" "}
                  <span className="text-slate-500">({selected.reported?.email})</span>
                </dd>
              </div>
              {selected.conversation_id && (
                <div>
                  <dt className="text-slate-500">Conversation</dt>
                  <dd className="text-white">#{selected.conversation_id}</dd>
                </div>
              )}
            </dl>

            {selected.details && (
              <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950 p-3">
                <p className="text-xs font-medium uppercase text-slate-500">Details</p>
                <p className="mt-1 text-sm text-slate-200">{selected.details}</p>
              </div>
            )}

            {selected.conversation_id && (
              <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950 p-3">
                <p className="text-xs font-medium uppercase text-slate-500">
                  Conversation transcript
                </p>
                {loadingMessages ? (
                  <p className="mt-2 text-sm text-slate-500">Loading messages…</p>
                ) : messages.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">No messages in this thread.</p>
                ) : (
                  <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
                    {messages.map((m) => (
                      <li key={m.id} className="text-sm">
                        <span className="font-medium text-slate-300">
                          {m.sender_name}:
                        </span>{" "}
                        <span className="text-slate-400">
                          {m.body || (m.attachment ? "[attachment]" : "")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <label className="mt-4 block">
              <span className="text-xs font-medium text-slate-500">Internal notes</span>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="mt-1"
              />
            </label>

            {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

            <div className="mt-4 flex flex-wrap gap-2">
              <AdminButton
                size="sm"
                disabled={busy}
                onClick={() => void updateStatus("actioned")}
              >
                Action taken
              </AdminButton>
              <AdminButton
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => void updateStatus("dismissed")}
              >
                Dismiss
              </AdminButton>
              <AdminButton
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => void updateStatus("reviewed")}
              >
                Mark reviewed
              </AdminButton>
              <AdminButton
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => void updateStatus("open")}
              >
                Reopen
              </AdminButton>
            </div>
          </>
        )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
