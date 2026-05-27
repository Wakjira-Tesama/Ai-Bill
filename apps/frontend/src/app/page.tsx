import Link from 'next/link';
import { ArrowRight, Shield, Clock, Receipt } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="text-xl font-bold text-brand-700 dark:text-brand-500">
          BillPay ET
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link href="/login" className="btn-secondary">
            Log in
          </Link>
          <Link href="/register" className="btn-primary">
            Get started
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        <section className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="mb-4 inline-block rounded-full bg-brand-100 px-4 py-1 text-sm font-medium text-brand-800 dark:bg-brand-900/40 dark:text-brand-300">
              Ethiopian fintech · Telebirr powered
            </p>
            <h1 className="text-4xl font-bold leading-tight md:text-5xl">
              Never miss a bill payment again
            </h1>
            <p className="mt-6 text-lg text-slate-600 dark:text-slate-400">
              Automate electricity, water, internet, rent, school fees and taxes.
              Pay on time via Telebirr, save receipts, and get smart alerts.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/register" className="btn-primary inline-flex items-center gap-2">
                Start free <ArrowRight size={18} />
              </Link>
              <Link href="/login" className="btn-secondary">
                View demo dashboard
              </Link>
            </div>
          </div>
          <div className="card relative overflow-hidden bg-gradient-to-br from-brand-600 to-brand-900 p-8 text-white">
            <p className="text-sm opacity-80">Wallet balance</p>
            <p className="mt-2 text-4xl font-bold">10,000 ETB</p>
            <p className="mt-6 text-sm opacity-80">Next auto-payment</p>
            <p className="text-xl font-semibold">EEU Electricity — 1,200 ETB</p>
            <p className="mt-1 text-sm text-brand-100">Due today · Auto-pay ON</p>
          </div>
        </section>

        <section className="mt-24 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Clock,
              title: 'Auto-pay on due date',
              desc: 'Scheduler runs hourly and pays via Telebirr when bills are due.',
            },
            {
              icon: Receipt,
              title: 'Receipt capture',
              desc: 'PDF receipts generated and stored in the cloud after every payment.',
            },
            {
              icon: Shield,
              title: 'Secure & reliable',
              desc: 'JWT auth, encrypted keys, idempotent payments, and retry queue.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card">
              <Icon className="text-brand-600" size={28} />
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-slate-500">{desc}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
