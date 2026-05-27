'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatMoney, cn } from '@/lib/utils';

export default function TransactionsPage() {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    api<{ items: Record<string, unknown>[] }>('/payments/history')
      .then((r) => setItems(r.items))
      .catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Transactions</h2>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-slate-500">
              <th className="pb-2">Bill</th>
              <th className="pb-2">Amount</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Date</th>
            </tr>
          </thead>
          <tbody>
            {items.map((t) => (
              <tr key={String(t.id)} className="border-b border-[var(--border)]">
                <td className="py-3">
                  {(t.bill as { name?: string })?.name || '—'}
                </td>
                <td>{formatMoney(Number(t.amount))}</td>
                <td>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs',
                      t.status === 'SUCCESS' && 'bg-green-100 text-green-800',
                      t.status === 'FAILED' && 'bg-red-100 text-red-800',
                      t.status !== 'SUCCESS' && t.status !== 'FAILED' && 'bg-slate-100',
                    )}
                  >
                    {String(t.status)}
                  </span>
                </td>
                <td>
                  {t.paidAt
                    ? new Date(String(t.paidAt)).toLocaleString('en-ET')
                    : new Date(String(t.createdAt)).toLocaleString('en-ET')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
