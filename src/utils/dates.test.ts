import { describe, expect, it } from 'vitest';
import { addDays, addMonths, currentMonthIST, daysInMonth, monthRange, todayIST } from './dates.js';

describe('dates', () => {
  it('addMonths crosses year boundaries both ways', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(addMonths('2026-03', -15)).toBe('2024-12');
    expect(addMonths('2026-05', 0)).toBe('2026-05');
  });

  it('daysInMonth handles leap years and the 2100 exception', () => {
    expect(daysInMonth('2028-02')).toBe(29);
    expect(daysInMonth('2000-02')).toBe(29);
    expect(daysInMonth('2100-02')).toBe(28);
    expect(daysInMonth('2026-04')).toBe(30);
  });

  it('monthRange for December ends on 1 January', () => {
    expect(monthRange('2026-12')).toEqual({ start: '2026-12-01', end: '2027-01-01' });
  });

  it('addDays crosses month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('todayIST flips at 18:30 UTC (midnight IST)', () => {
    expect(todayIST(new Date('2026-11-29T18:29:59Z'))).toBe('2026-11-29');
    expect(todayIST(new Date('2026-11-29T18:30:00Z'))).toBe('2026-11-30');
    expect(currentMonthIST(new Date('2026-12-31T18:30:00Z'))).toBe('2027-01');
  });
});
