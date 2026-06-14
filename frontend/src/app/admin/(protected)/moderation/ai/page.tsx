"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type AiModerationFlagRow } from "@/lib/admin-api";
import { AdminButton } from "@/components/admin/ui/button";
import { Badge } from "@/components/admin/ui/badge";
import { Card } from "@/components/admin/ui/card";
import { Select } from "@/components/admin/ui/input";

export default function AdminAiModerationPage() {
  const [flags, setFlags] = useState<AiModerationFlagRow[]>([]);
  const [status, setStatus] = useState("open");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    adminApi
      .listAiFlags(status)
      .then((r) => setFlags(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }

  useEffect(() => {
    load();
  }, [status]);

  async function decide(id: number, decision: "reviewed" | "dismissed" | "actioned") {
    if (
      decision === "actioned" &&
      !confirm("Action this flag? The flagged user will be shadowbanned.")
    ) {
      return;
    }
    setBusyId(id);
    setError(null);
    try {
      await adminApi.decideAiFlag(id, decision);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-slate-400">Heuristic AI moderation queue (scam/spam/toxicity patterns). Actioning a flag shadowbans the user.</p>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">Open</option>
          <option value="reviewed">Reviewed</option>
          <option value="dismissed">Dismissed</option>
          <option value="actioned">Actioned</option>
        </Select>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {flags.length === 0 ? (
        <Card className="p-6 text-slate-400">No flags in this status.</Card>
      ) : (
        <Card className="divide-y divide-slate-800">
          {flags.map((flag) => (
            <div key={flag.id} className="space-y-2 px-4 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="warning">{flag.flag_type}</Badge>
                <Badge variant="info">Score {flag.score}</Badge>
                {flag.user && (
                  <Link href={`/admin/users/${flag.user.id}`} className="text-sm text-sky-400 hover:underline">
                    {flag.user.name}
                  </Link>
                )}
                <Link
                  href={`/admin/moderation`}
                  className="text-xs text-slate-500 hover:text-slate-300"
                >
                  Conversation #{flag.conversation_id}
                </Link>
              </div>
              {flag.snippet && (
                <p className="rounded-lg border border-slate-800 bg-slate-950 p-3 text-sm text-slate-300">
                  {flag.snippet}
                </p>
              )}
              {flag.signals.length > 0 && (
                <p className="text-xs text-slate-500">Signals: {flag.signals.join(", ")}</p>
              )}
              {flag.status === "open" && (
                <div className="flex gap-2">
                  <AdminButton size="sm" disabled={busyId === flag.id} onClick={() => void decide(flag.id, "actioned")}>
                    Action & shadowban
                  </AdminButton>
                  <AdminButton size="sm" variant="secondary" disabled={busyId === flag.id} onClick={() => void decide(flag.id, "dismissed")}>
                    Dismiss
                  </AdminButton>
                  <AdminButton size="sm" variant="ghost" disabled={busyId === flag.id} onClick={() => void decide(flag.id, "reviewed")}>
                    Mark reviewed
                  </AdminButton>
                </div>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
