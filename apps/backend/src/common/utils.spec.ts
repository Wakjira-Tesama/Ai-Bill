import { addFrequency, generateIdempotencyKey, isSameDay } from '@telebirr/utils';
import { BillFrequency } from '@telebirr/types';

describe('utils', () => {
  it('adds monthly frequency', () => {
    const d = new Date('2026-01-15');
    const next = addFrequency(d, BillFrequency.MONTHLY);
    expect(next.getMonth()).toBe(1);
  });

  it('generates stable idempotency key', () => {
    const key = generateIdempotencyKey('bill-1', new Date('2026-05-28'));
    expect(key).toBe('pay_bill-1_2026-05-28');
  });

  it('compares same day', () => {
    expect(isSameDay(new Date('2026-05-28T10:00'), new Date('2026-05-28T22:00'))).toBe(true);
  });
});
