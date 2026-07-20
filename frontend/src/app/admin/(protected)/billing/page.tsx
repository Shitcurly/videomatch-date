"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminApi, type BillingPaymentRow } from "@/lib/admin-api";
import { AdminButton } from "@/components/admin/ui/button";
import { Card } from "@/components/admin/ui/card";

export default function AdminBillingPage() {
  const [payments, setPayments] = useState<BillingPaymentRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  function load() {
    adminApi
      .listPayments({ status: "paid" })
      .then((r) => setPayments(r.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }

  useEffect(() => {
    load();
  }, []);

  async function refund(id: number) {
    if (!confirm("Issue a full Stripe refund for this booking?")) return;
    setBusyId(id);
    setError(null);
    try {
      await adminApi.refundPayment(id);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Refund failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">
        Themed event booking payments via Stripe. Refunds require Stripe to be configured.
      </p>
      {error && <p className="text-sm text-red-400">{error}</p>}
      {payments.length === 0 ? (
        <p className="text-slate-400">No paid bookings found.</p>
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/80 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 text-white">
                    {p.themed_event_title ?? `#${p.id}`}
                  </td>
                  <td className="px-4 py-3">
                    {p.user ? (
                      <Link
                        href={`/admin/users/${p.user.id}`}
                        className="text-sky-400 hover:underline"
                      >
                        {p.user.name}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {(p.amount_cents / 100).toFixed(2)} {p.currency.toUpperCase()}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {p.paid_at ? new Date(p.paid_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <AdminButton
                      size="sm"
                      variant="destructive"
                      disabled={busyId === p.id || !p.stripe_payment_intent_id}
                      onClick={() => void refund(p.id)}
                    >
                      Refund
                    </AdminButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
