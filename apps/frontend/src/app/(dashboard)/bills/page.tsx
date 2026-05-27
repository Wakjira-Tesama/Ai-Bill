'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatMoney, cn } from '@/lib/utils';
import { Plus } from 'lucide-react';

const CATEGORIES = [
  'ELECTRICITY', 'WATER', 'INTERNET', 'TAX', 'RENT',
  'SUBSCRIPTION', 'SCHOOL_FEES', 'INSURANCE', 'OTHER',
];

export default function BillsPage() {
  const [bills, setBills] = useState<Record<string, unknown>[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'ELECTRICITY',
    serviceProvider: '',
    accountNumber: '',
    amount: '',
    dueDate: '',
    frequency: 'MONTHLY',
    autoPayEnabled: false,
  });

  function load() {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    api<Record<string, unknown>[]>(`/bills?${params}`).then(setBills).catch(console.error);
  }

  useEffect(() => { load(); }, [search, category]);

  async function createBill(e: React.FormEvent) {
    e.preventDefault();
    await api('/bills', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        amount: parseFloat(form.amount),
      }),
    });
    setShowForm(false);
    load();
  }

  async function toggleAutoPay(id: string, enabled: boolean) {
    await api(`/bills/${id}/auto-pay`, {
      method: 'PUT',
      body: JSON.stringify({ enabled }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Bills</h2>
        <button
          type="button"
          className="btn-primary flex items-center gap-2"
          onClick={() => setShowForm(!showForm)}
        >
          <Plus size={18} /> Add bill
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          className="input max-w-xs"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="input max-w-xs"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {showForm && (
        <form onSubmit={createBill} className="card grid gap-4 md:grid-cols-2">
          <input className="input" placeholder="Bill name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <select className="input" value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input className="input" placeholder="Service provider" value={form.serviceProvider}
            onChange={(e) => setForm({ ...form, serviceProvider: e.target.value })} required />
          <input className="input" placeholder="Account number" value={form.accountNumber}
            onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} required />
          <input className="input" type="number" placeholder="Amount" value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <input className="input" type="date" value={form.dueDate}
            onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
          <label className="flex items-center gap-2 md:col-span-2">
            <input type="checkbox" checked={form.autoPayEnabled}
              onChange={(e) => setForm({ ...form, autoPayEnabled: e.target.checked })} />
            Enable auto-pay
          </label>
          <button type="submit" className="btn-primary md:col-span-2">Save bill</button>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {bills.map((bill) => (
          <div key={String(bill.id)} className="card">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold">{String(bill.name)}</p>
                <p className="text-sm text-slate-500">{String(bill.category)}</p>
              </div>
              <span className={cn(
                'rounded-full px-2 py-0.5 text-xs',
                bill.autoPayEnabled ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-600',
              )}>
                {bill.autoPayEnabled ? 'Auto-pay' : 'Manual'}
              </span>
            </div>
            <p className="mt-4 text-xl font-bold">{formatMoney(Number(bill.amount))}</p>
            <p className="text-sm text-slate-500">
              Due {new Date(String(bill.nextDueDate)).toLocaleDateString('en-ET')}
            </p>
            <button
              type="button"
              className="btn-secondary mt-4 w-full text-sm"
              onClick={() => toggleAutoPay(String(bill.id), !bill.autoPayEnabled)}
            >
              {bill.autoPayEnabled ? 'Disable' : 'Enable'} auto-pay
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
