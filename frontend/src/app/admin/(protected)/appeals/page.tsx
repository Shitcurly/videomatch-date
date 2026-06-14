"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type AppealRow } from "@/lib/admin-api";
import { AdminButton } from "@/components/admin/ui/button";
import { Badge, appealStatusBadgeVariant, userStatusBadgeVariant } from "@/components/admin/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { Select, Textarea } from "@/components/admin/ui/input";
import { cn } from "@/lib/utils";
import { useQueueKeyboard } from "@/hooks/use-queue-keyboard";

export default function AdminAppealsPage() {
  const [appeals, setAppeals] = useState<AppealRow[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState("open");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = appeals.find((a) => a.id === selectedId) ?? null;

  useQueueKeyboard(appeals, selectedId, setSelectedId);

  const load = useCallback(() => {
    adminApi
      .listAppeals(statusFilter)
      .then((r) => {
        setAppeals(r.data);
        if (r.data.length > 0 && !r.data.some((a) => a.id === selectedId)) {
          setSelectedId(r.data[0].id);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [statusFilter, selectedId]);

  useEffect(() => {
    load();
  }, [load]);

  async function resolve(decision: "approved" | "denied") {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.resolveAppeal(selected.id, {
        decision,
        admin_notes: notes || undefined,
      });
      setAppeals((prev) =>
        prev.map((a) => (a.id === selected.id ? res.data : a)),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to resolve");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      <Card className="flex w-full max-w-md flex-col overflow-hidden">
        <CardHeader className="p-3">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full"
          >
            <option value="open">Open</option>
            <option value="approved">Approved</option>
            <option value="denied">Denied</option>
          </Select>
        </CardHeader>
        <div className="flex-1 overflow-y-auto">
          {appeals.map((appeal) => (
            <button
              key={appeal.id}
              type="button"
              onClick={() => setSelectedId(appeal.id)}
              className={cn(
                "w-full border-b border-slate-800 px-4 py-3 text-left transition-colors",
                selectedId === appeal.id ? "bg-slate-800" : "hover:bg-slate-800/50",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-white">
                  Appeal #{appeal.id} · {appeal.user?.name}
                </p>
                <Badge variant={appealStatusBadgeVariant(appeal.status)}>
                  {appeal.status}
                </Badge>
              </div>
            </button>
          ))}
          {appeals.length === 0 && (
            <p className="p-4 text-sm text-slate-500">No appeals in this queue.</p>
          )}
        </div>
      </Card>

      <Card className="flex min-w-0 flex-1 flex-col">
        <CardContent className="flex-1 p-5">
          {!selected ? (
            <p className="text-slate-500">Select an appeal to review.</p>
          ) : (
            <>
              <CardTitle className="text-lg">Appeal #{selected.id}</CardTitle>
              {selected.user && (
                <p className="mt-1 text-sm text-slate-400">
                  <Link
                    href={`/admin/users/${selected.user.id}`}
                    className="text-sky-400 hover:underline"
                  >
                    {selected.user.name}
                  </Link>{" "}
                  <Badge
                    variant={userStatusBadgeVariant(selected.user.status)}
                    className="ml-1"
                  >
                    {selected.user.status}
                  </Badge>
                </p>
              )}
              <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950 p-3">
                <p className="text-xs uppercase text-slate-500">User reason</p>
                <p className="mt-1 text-sm text-slate-200">{selected.reason}</p>
              </div>
              {selected.status === "open" && (
                <>
                  <label className="mt-4 block">
                    <span className="text-xs text-slate-500">Admin notes</span>
                    <Textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      className="mt-1"
                    />
                  </label>
                  {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
                  <div className="mt-4 flex gap-2">
                    <AdminButton
                      size="sm"
                      disabled={busy}
                      onClick={() => void resolve("approved")}
                    >
                      Approve & restore
                    </AdminButton>
                    <AdminButton
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void resolve("denied")}
                    >
                      Deny
                    </AdminButton>
                  </div>
                </>
              )}
              {selected.admin_notes && (
                <p className="mt-4 text-sm text-slate-400">
                  Notes: {selected.admin_notes}
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
