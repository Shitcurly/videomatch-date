"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { GlassPanel } from "@/components/ui/glass-panel";

export function BlockedUsersPanel() {
  const [users, setUsers] = useState<
    { user_id: number; first_name: string; blocked_at: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getBlockedUsers();
      setUsers(res.data);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load blocked users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleUnblock(userId: number) {
    setBusyId(userId);
    setError(null);
    try {
      await api.unblockUser(userId);
      setUsers((prev) => prev.filter((u) => u.user_id !== userId));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not unblock user");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <GlassPanel className="p-6">
        <p className="text-sm text-ink-muted">Loading blocked users…</p>
      </GlassPanel>
    );
  }

  if (users.length === 0) {
    return null;
  }

  return (
    <GlassPanel className="p-6">
      <h2 className="font-display text-lg text-ink">Blocked users</h2>
      <p className="mt-1 text-sm text-ink-muted">
        People you have blocked. Unblock to message or see them again.
      </p>
      <ul className="mt-4 space-y-2">
        {users.map((user) => (
          <li
            key={user.user_id}
            className="flex items-center justify-between gap-3 rounded-xl border border-accent-soft px-3 py-2.5"
          >
            <span className="text-sm font-medium text-ink">{user.first_name}</span>
            <Button
              size="sm"
              variant="secondary"
              disabled={busyId === user.user_id}
              onClick={() => void handleUnblock(user.user_id)}
            >
              {busyId === user.user_id ? "Unblocking…" : "Unblock"}
            </Button>
          </li>
        ))}
      </ul>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
    </GlassPanel>
  );
}
