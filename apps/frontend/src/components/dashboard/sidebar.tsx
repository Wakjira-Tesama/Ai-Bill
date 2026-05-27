'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Receipt,
  CreditCard,
  FileText,
  Bell,
  Settings,
  Shield,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const links = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/bills', label: 'Bills', icon: Receipt },
  { href: '/transactions', label: 'Transactions', icon: CreditCard },
  { href: '/receipts', label: 'Receipts', icon: FileText },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/admin', label: 'Admin', icon: Shield },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 flex-shrink-0 border-r border-[var(--border)] bg-[var(--card)] p-4 md:block">
      <div className="mb-8 flex items-center gap-2 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
          <Zap size={20} />
        </div>
        <div>
          <p className="font-bold text-brand-700 dark:text-brand-500">BillPay ET</p>
          <p className="text-xs text-slate-500">Telebirr Auto Pay</p>
        </div>
      </div>
      <nav className="space-y-1">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
              pathname === href
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:bg-brand-50 dark:text-slate-300 dark:hover:bg-slate-800',
            )}
          >
            <Icon size={18} />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
