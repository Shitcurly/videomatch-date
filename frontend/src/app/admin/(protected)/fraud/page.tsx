"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type FraudCluster } from "@/lib/admin-api";
import { Badge } from "@/components/admin/ui/badge";
import { Card } from "@/components/admin/ui/card";

export default function AdminFraudPage() {
  const [clusters, setClusters] = useState<FraudCluster[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .listFraudClusters()
      .then((r) => setClusters(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, []);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">
        Accounts sharing login IP addresses (from login event history). Investigate clusters with 2+ users.
      </p>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {clusters.length === 0 ? (
        <Card className="p-6 text-slate-400">No shared-IP clusters detected yet.</Card>
      ) : (
        <div className="space-y-3">
          {clusters.map((cluster) => (
            <Card key={cluster.ip_address} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-sm text-white">{cluster.ip_address}</p>
                <Badge variant="warning">{cluster.user_count} accounts</Badge>
              </div>
              <ul className="mt-3 divide-y divide-slate-800">
                {cluster.users.map((user) => (
                  <li key={user.id} className="py-2 text-sm">
                    <Link href={`/admin/users/${user.id}`} className="text-sky-400 hover:underline">
                      {user.name}
                    </Link>
                    <span className="ml-2 text-slate-500">{user.email}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
