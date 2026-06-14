"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { adminApi, type AdminUserRow } from "@/lib/admin-api";
import { Badge, userStatusBadgeVariant } from "@/components/admin/ui/badge";
import { Card } from "@/components/admin/ui/card";
import { Input, Select } from "@/components/admin/ui/input";

function UsersTable() {
  const searchParams = useSearchParams();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .searchUsers(q || undefined, status || undefined)
      .then((r) => setUsers(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [q, status]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Input
          type="search"
          placeholder="Search by name, email, or ID…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[240px] flex-1"
        />
        <Select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="banned">Banned</option>
          <option value="shadowbanned">Shadowbanned</option>
        </Select>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900/80 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-slate-800">
                <td className="px-4 py-3">
                  <p className="font-medium text-white">{user.name}</p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={userStatusBadgeVariant(user.status)}>
                    {user.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-slate-400">
                  {new Date(user.created_at).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/admin/users/${user.id}`}
                    className="text-sky-400 hover:underline"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <p className="p-4 text-sm text-slate-500">No users found.</p>
        )}
      </Card>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<p className="text-slate-400">Loading users…</p>}>
      <UsersTable />
    </Suspense>
  );
}
