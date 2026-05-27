import { BillFrequency } from '@telebirr/types';

export function formatCurrency(amount: number, currency = 'ETB'): string {
  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

export function addFrequency(date: Date, frequency: BillFrequency): Date {
  const next = new Date(date);
  switch (frequency) {
    case BillFrequency.WEEKLY:
      next.setDate(next.getDate() + 7);
      break;
    case BillFrequency.MONTHLY:
      next.setMonth(next.getMonth() + 1);
      break;
    case BillFrequency.QUARTERLY:
      next.setMonth(next.getMonth() + 3);
      break;
    case BillFrequency.YEARLY:
      next.setFullYear(next.getFullYear() + 1);
      break;
  }
  return next;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function generateIdempotencyKey(
  billId: string,
  dueDate: Date,
): string {
  return `pay_${billId}_${dueDate.toISOString().slice(0, 10)}`;
}

export { normalizeTelebirrPhone } from './telebirr-phone';

export function maskPhone(phone: string): string {
  if (phone.length < 4) return '****';
  return phone.slice(0, 3) + '****' + phone.slice(-2);
}
