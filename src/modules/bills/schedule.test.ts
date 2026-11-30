import { describe, expect, it } from 'vitest';
import { getOccurrenceStatus, nextDueDate } from './schedule.js';

describe('nextDueDate', () => {
  it('keeps the anchor day and clamps to month end: 31 Jan -> 28 Feb -> 31 Mar', () => {
    const feb = nextDueDate('2027-01-31', 'MONTHLY', 31);
    expect(feb).toBe('2027-02-28');
    expect(nextDueDate(feb!, 'MONTHLY', 31)).toBe('2027-03-31');
  });

  it('uses 29 Feb in a leap year', () => {
    expect(nextDueDate('2028-01-31', 'MONTHLY', 31)).toBe('2028-02-29');
  });

  it('quarterly from 30 Nov goes to 28 Feb, then 30 May', () => {
    const feb = nextDueDate('2026-11-30', 'QUARTERLY', 30);
    expect(feb).toBe('2027-02-28');
    expect(nextDueDate(feb!, 'QUARTERLY', 30)).toBe('2027-05-30');
  });

  it('yearly 29 Feb returns to 29 Feb in the next leap year', () => {
    let date = '2028-02-29';
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      date = nextDueDate(date, 'YEARLY', 29)!;
      seen.push(date);
    }
    expect(seen).toEqual(['2029-02-28', '2030-02-28', '2031-02-28', '2032-02-29']);
  });

  it('a one-time bill has no next date', () => {
    expect(nextDueDate('2026-11-30', 'ONE_TIME', 30)).toBeNull();
  });
});

describe('getOccurrenceStatus', () => {
  const status = (o: { status: 'PAID' | 'UNPAID'; dueDate: string }) => getOccurrenceStatus(o, 3, '2026-11-30');

  it('is PAID, OVERDUE, DUE_SOON or UPCOMING', () => {
    expect(status({ status: 'PAID', dueDate: '2026-01-01' })).toBe('PAID');
    expect(status({ status: 'UNPAID', dueDate: '2026-11-29' })).toBe('OVERDUE');
    expect(status({ status: 'UNPAID', dueDate: '2026-11-30' })).toBe('DUE_SOON');
    expect(status({ status: 'UNPAID', dueDate: '2026-12-03' })).toBe('DUE_SOON');
    expect(status({ status: 'UNPAID', dueDate: '2026-12-04' })).toBe('UPCOMING');
  });
});
