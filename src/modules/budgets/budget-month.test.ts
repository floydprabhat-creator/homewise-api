import { describe, expect, it } from 'vitest';
import { assertBudgetMonthEditable } from './budget-month.js';

const check = (month: string) => () => assertBudgetMonthEditable(month, '2026-11');

describe('assertBudgetMonthEditable (BUG-015)', () => {
  it('allows this month and next month, including across a year end', () => {
    expect(check('2026-11')).not.toThrow();
    expect(check('2026-12')).not.toThrow();
    expect(() => assertBudgetMonthEditable('2027-01', '2026-12')).not.toThrow();
  });

  it('refuses past months with PAST_MONTH', () => {
    expect(check('2026-10')).toThrow(expect.objectContaining({ status: 409, code: 'PAST_MONTH' }));
    expect(check('2025-01')).toThrow(expect.objectContaining({ code: 'PAST_MONTH' }));
  });

  it('refuses anything beyond next month', () => {
    expect(check('2027-01')).toThrow(expect.objectContaining({ status: 400 }));
    expect(check('2030-01')).toThrow(expect.objectContaining({ status: 400 }));
    expect(() => assertBudgetMonthEditable('2027-02', '2026-12')).toThrow(expect.objectContaining({ status: 400 }));
  });
});
