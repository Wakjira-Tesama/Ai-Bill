'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function SettingsPage() {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [threshold, setThreshold] = useState('500');
  const [telebirrPhone, setTelebirrPhone] = useState('');
  const [telebirrStatus, setTelebirrStatus] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    Promise.all([
      api<Record<string, unknown>>('/users/me'),
      api<Record<string, unknown>>('/telebirr/status'),
    ]).then(([p, ts]) => {
      setProfile(p);
      setThreshold(String(p.minBalanceThreshold ?? 500));
      setTelebirrPhone(String(p.telebirrPhone || ''));
      setTelebirrStatus(ts);
    }).catch(console.error);
  }, []);

  async function linkTelebirr() {
    const res = await api<{ telebirrPhone: string; message: string }>(
      '/telebirr/link-account',
      {
        method: 'PUT',
        body: JSON.stringify({ phone: telebirrPhone }),
      },
    );
    alert(res.message + ' — ' + res.telebirrPhone);
    setProfile((p) => (p ? { ...p, telebirrPhone: res.telebirrPhone } : p));
  }

  async function saveThreshold() {
    await api('/wallet/threshold', {
      method: 'PUT',
      body: JSON.stringify({ threshold: parseFloat(threshold) }),
    });
    alert('Threshold updated');
  }

  async function sendOtp() {
    await api('/auth/send-phone-otp', { method: 'POST' });
    alert('OTP sent to your phone');
  }

  return (
    <div className="max-w-xl space-y-6">
      <h2 className="text-2xl font-bold">Settings</h2>
      {profile && (
        <div className="card space-y-2 text-sm">
          <p><span className="text-slate-500">Name:</span> {String(profile.firstName)} {String(profile.lastName)}</p>
          <p><span className="text-slate-500">Email:</span> {String(profile.email)} {profile.emailVerified ? '✓' : ''}</p>
          <p><span className="text-slate-500">Phone:</span> {String(profile.phone || '—')} {profile.phoneVerified ? '✓' : ''}</p>
        </div>
      )}
      <div className="card space-y-4">
        <h3 className="font-semibold">Low balance threshold</h3>
        <input
          className="input"
          type="number"
          value={threshold}
          onChange={(e) => setThreshold(e.target.value)}
        />
        <button type="button" className="btn-primary" onClick={saveThreshold}>
          Save threshold
        </button>
      </div>
      <div className="card space-y-4">
        <h3 className="font-semibold">Telebirr account</h3>
        {telebirrStatus && (
          <p className="text-sm text-slate-500">
            Mode: {telebirrStatus.mock ? 'Mock (no real charges)' : 'Live'} —{' '}
            {String(telebirrStatus.message)}
          </p>
        )}
        <input
          className="input"
          placeholder="0987269592"
          value={telebirrPhone}
          onChange={(e) => setTelebirrPhone(e.target.value)}
        />
        <button type="button" className="btn-primary" onClick={linkTelebirr}>
          Link Telebirr number
        </button>
      </div>
      <div className="card">
        <h3 className="font-semibold">Phone verification</h3>
        <button type="button" className="btn-secondary mt-4" onClick={sendOtp}>
          Send OTP
        </button>
      </div>
    </div>
  );
}
