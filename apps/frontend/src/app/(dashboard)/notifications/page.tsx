'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function NotificationsPage() {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    api<Record<string, unknown>[]>('/notifications').then(setItems).catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Notifications</h2>
      <div className="space-y-3">
        {items.map((n) => (
          <div
            key={String(n.id)}
            className={`card ${!n.read ? 'border-brand-300' : ''}`}
          >
            <p className="font-semibold">{String(n.title)}</p>
            <p className="mt-1 text-sm text-slate-500">{String(n.message)}</p>
            <p className="mt-2 text-xs text-slate-400">
              {new Date(String(n.createdAt)).toLocaleString('en-ET')}
            </p>
          </div>
        ))}
        {!items.length && <p className="text-slate-500">No notifications</p>}
      </div>
    </div>
  );
}
