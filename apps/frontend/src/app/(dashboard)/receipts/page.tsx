'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/utils';
import { Download } from 'lucide-react';

export default function ReceiptsPage() {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    api<{ items: Record<string, unknown>[] }>('/receipts')
      .then((r) => setItems(r.items))
      .catch(console.error);
  }, []);

  async function download(id: string) {
    const res = await api<{ url: string }>(`/receipts/${id}/download`);
    if (res.url) window.open(res.url, '_blank');
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Receipts</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((r) => (
          <div key={String(r.id)} className="card flex items-center justify-between">
            <div>
              <p className="font-semibold">{String(r.provider)}</p>
              <p className="text-sm text-slate-500">{String(r.reference)}</p>
              <p className="mt-2 font-bold">{formatMoney(Number(r.amount))}</p>
              <p className="text-xs text-slate-500">
                {new Date(String(r.paidAt)).toLocaleString('en-ET')}
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => download(String(r.id))}
            >
              <Download size={18} />
            </button>
          </div>
        ))}
        {!items.length && (
          <p className="text-slate-500">No receipts yet. Payments will generate receipts automatically.</p>
        )}
      </div>
    </div>
  );
}
