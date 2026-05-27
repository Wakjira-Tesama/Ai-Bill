'use client';

import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Calendar,
  AlertTriangle,
  CheckCircle,
  Wallet,
  Zap,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/utils';
import { StatCard } from '@/components/dashboard/stat-card';

interface Stats {
  upcomingBills: number;
  overdueBills: number;
  paidThisMonth: number;
  monthlySpending: number;
  autoPaymentsCount: number;
}

interface WalletBalance {
  balance: number;
  currency: string;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [wallet, setWallet] = useState<WalletBalance | null>(null);
  const [chart, setChart] = useState<{ month: number; total: number }[]>([]);
  const year = new Date().getFullYear();
  const [bills, setBills] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    Promise.all([
      api<Stats>('/bills/dashboard-stats'),
      api<WalletBalance>('/wallet/balance'),
      api<{ month: number; total: number }[]>('/reports/monthly'),
      api<Record<string, unknown>[]>('/bills?status=upcoming'),
    ]).then(([s, w, c, b]) => {
      setStats(s);
      setWallet(w);
      setChart(c);
      setBills(b.slice(0, 5));
    }).catch(console.error);
  }, []);

  const chartData = chart.map((m) => ({
    name: new Date(year, m.month - 1).toLocaleString('en', { month: 'short' }),
    total: m.total,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <p className="text-slate-500">Track bills, payments, and wallet status</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Upcoming bills"
          value={String(stats?.upcomingBills ?? '—')}
          icon={Calendar}
        />
        <StatCard
          title="Overdue"
          value={String(stats?.overdueBills ?? '—')}
          icon={AlertTriangle}
        />
        <StatCard
          title="Paid this month"
          value={String(stats?.paidThisMonth ?? '—')}
          icon={CheckCircle}
        />
        <StatCard
          title="Wallet balance"
          value={wallet ? formatMoney(wallet.balance) : '—'}
          icon={Wallet}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h3 className="font-semibold">Monthly spending</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(v: number) => formatMoney(v)} />
                <Bar dataKey="total" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 className="font-semibold">Summary</h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex justify-between">
              <span className="text-slate-500">Monthly spending</span>
              <span className="font-medium">
                {stats ? formatMoney(stats.monthlySpending) : '—'}
              </span>
            </li>
            <li className="flex justify-between">
              <span className="text-slate-500">Auto-payments active</span>
              <span className="font-medium">{stats?.autoPaymentsCount ?? '—'}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Upcoming bills</h3>
          <Zap className="text-brand-600" size={20} />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-left text-slate-500">
                <th className="pb-2">Name</th>
                <th className="pb-2">Provider</th>
                <th className="pb-2">Amount</th>
                <th className="pb-2">Due</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((b) => (
                <tr key={String(b.id)} className="border-b border-[var(--border)]">
                  <td className="py-3">{String(b.name)}</td>
                  <td>{String(b.serviceProvider)}</td>
                  <td>{formatMoney(Number(b.amount))}</td>
                  <td>
                    {new Date(String(b.nextDueDate)).toLocaleDateString('en-ET')}
                  </td>
                </tr>
              ))}
              {!bills.length && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    No upcoming bills
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
