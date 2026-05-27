'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/utils';

export default function AdminPage() {
  const [analytics, setAnalytics] = useState<Record<string, number> | null>(null);
  const [failed, setFailed] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    Promise.all([
      api<Record<string, number>>('/admin/analytics'),
      api<Record<string, unknown>[]>('/admin/failed-payments'),
    ])
      .then(([a, f]) => {
        setAnalytics(a);
        setFailed(f);
      })
      .catch(() => setAnalytics(null));
  }, []);

  if (!analytics) {
    return (
      <div className="card">
        <p className="text-slate-500">Admin access required. Log in as admin@telebirr-bills.et</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Admin dashboard</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Users', analytics.totalUsers],
          ['Transactions', analytics.totalTransactions],
          ['Success rate', `${analytics.successRate?.toFixed(1)}%`],
          ['Volume', formatMoney(analytics.totalVolume)],
        ].map(([label, value]) => (
          <div key={String(label)} className="card">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className="card">
        <h3 className="font-semibold">Failed payments</h3>
        <ul className="mt-4 space-y-2 text-sm">
          {failed.map((t) => (
            <li key={String(t.id)} className="border-b border-[var(--border)] py-2">
              {(t.bill as { name?: string })?.name} — {String(t.failureReason)}
            </li>
          ))}
          {!failed.length && <li className="text-slate-500">No failed payments</li>}
        </ul>
      </div>
    </div>
  );
}
