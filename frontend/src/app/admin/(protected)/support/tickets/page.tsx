"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type SupportTicketRow } from "@/lib/admin-api";
import { AdminButton } from "@/components/admin/ui/button";
import { Badge, priorityBadgeVariant } from "@/components/admin/ui/badge";
import { Card, CardContent } from "@/components/admin/ui/card";
import { Select, Textarea } from "@/components/admin/ui/input";
import { useQueueKeyboard } from "@/hooks/use-queue-keyboard";
import { cn } from "@/lib/utils";

export default function AdminSupportTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicketRow[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState("open");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  const load = useCallback(() => {
    adminApi
      .listSupportTickets(statusFilter)
      .then((r) => {
        setTickets(r.data);
        if (r.data.length > 0 && !r.data.some((t) => t.id === selectedId)) {
          setSelectedId(r.data[0].id);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [statusFilter, selectedId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selectedId) return;
    adminApi
      .getSupportTicket(selectedId)
      .then((r) => setTickets((prev) => prev.map((t) => (t.id === selectedId ? r.data : t))))
      .catch(() => {});
  }, [selectedId]);

  useQueueKeyboard(tickets, selectedId, setSelectedId);

  async function assign() {
    if (!selected) return;
    setBusy(true);
    try {
      await adminApi.assignSupportTicket(selected.id);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Assign failed");
    } finally {
      setBusy(false);
    }
  }

  async function sendReply() {
    if (!selected || !reply.trim()) return;
    setBusy(true);
    try {
      await adminApi.replySupportTicket(selected.id, reply.trim());
      setReply("");
      const res = await adminApi.getSupportTicket(selected.id);
      setTickets((prev) => prev.map((t) => (t.id === selected.id ? res.data : t)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reply failed");
    } finally {
      setBusy(false);
    }
  }

  async function resolve() {
    if (!selected) return;
    setBusy(true);
    try {
      await adminApi.updateSupportTicket(selected.id, { status: "resolved" });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      <Card className="flex w-full max-w-md flex-col overflow-hidden">
        <div className="border-b border-slate-800 p-3">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full">
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </Select>
        </div>
        <div className="flex-1 overflow-y-auto">
          {tickets.map((ticket) => (
            <button
              key={ticket.id}
              type="button"
              onClick={() => setSelectedId(ticket.id)}
              className={cn(
                "w-full border-b border-slate-800 px-4 py-3 text-left",
                selectedId === ticket.id ? "bg-slate-800" : "hover:bg-slate-800/50",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-white">{ticket.ticket_number}</p>
                <Badge variant={priorityBadgeVariant(ticket.priority)}>{ticket.priority}</Badge>
              </div>
              <p className="mt-1 truncate text-sm text-slate-300">{ticket.subject}</p>
            </button>
          ))}
          {tickets.length === 0 && (
            <p className="p-4 text-sm text-slate-500">No tickets in this queue.</p>
          )}
        </div>
      </Card>

      <Card className="flex min-w-0 flex-1 flex-col">
        <CardContent className="flex-1 space-y-4 p-5">
          {!selected ? (
            <p className="text-slate-500">Select a ticket.</p>
          ) : (
            <>
              <div>
                <h2 className="text-lg font-semibold text-white">{selected.subject}</h2>
                <p className="text-sm text-slate-400">
                  {selected.ticket_number} · {selected.category}
                  {selected.user && (
                    <>
                      {" "}
                      ·{" "}
                      <Link href={`/admin/users/${selected.user.id}`} className="text-sky-400 hover:underline">
                        {selected.user.name}
                      </Link>
                    </>
                  )}
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-sm text-slate-200">
                {selected.body}
              </div>
              {selected.replies && selected.replies.length > 0 && (
                <ul className="space-y-2">
                  {selected.replies.map((r) => (
                    <li key={r.id} className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-sm">
                      <p className="text-xs text-slate-500">
                        {r.admin_name ?? "Agent"} · {new Date(r.created_at).toLocaleString()}
                        {r.is_internal && " · internal"}
                      </p>
                      <p className="mt-1 text-slate-200">{r.body}</p>
                    </li>
                  ))}
                </ul>
              )}
              {selected.status !== "resolved" && selected.status !== "closed" && (
                <>
                  <Textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} placeholder="Reply to user…" />
                  {error && <p className="text-sm text-red-400">{error}</p>}
                  <div className="flex flex-wrap gap-2">
                    {!selected.assigned_admin && (
                      <AdminButton size="sm" variant="secondary" disabled={busy} onClick={() => void assign()}>
                        Assign to me
                      </AdminButton>
                    )}
                    <AdminButton size="sm" disabled={busy} onClick={() => void sendReply()}>
                      Send reply
                    </AdminButton>
                    <AdminButton size="sm" variant="secondary" disabled={busy} onClick={() => void resolve()}>
                      Resolve
                    </AdminButton>
                  </div>
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
