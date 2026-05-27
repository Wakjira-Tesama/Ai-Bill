/** Normalize Ethiopian mobile to E.164 (+2519XXXXXXXX). */
export function normalizeTelebirrPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('251') && digits.length === 12) {
    return `+${digits}`;
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return `+251${digits.slice(1)}`;
  }
  if (digits.length === 9 && digits.startsWith('9')) {
    return `+251${digits}`;
  }
  throw new Error('Invalid Ethiopian phone. Use 09XXXXXXXX or +2519XXXXXXXX');
}
