import { describe, expect, it } from 'vitest';
import { addMonths, currentMonthIST } from '../../utils/dates.js';
import { MAX_REPORT_MONTHS, spendingReportQuerySchema } from './reports.schemas.js';

const parse = (q: object) => spendingReportQuerySchema.safeParse(q);

describe('spendingReportQuerySchema', () => {
  it('defaults to the last 6 months ending this month', () => {
    const result = parse({});
    const now = currentMonthIST();
    expect(result.success && result.data).toEqual({ from: addMonths(now, -5), to: now });
  });

  it('with only "to", starts 5 months earlier', () => {
    const result = parse({ to: '2026-08' });
    expect(result.success && result.data).toEqual({ from: '2026-03', to: '2026-08' });
  });

  it('accepts a single month and the maximum range', () => {
    expect(parse({ from: '2026-11', to: '2026-11' }).success).toBe(true);
    expect(parse({ from: '2025-12', to: '2026-11' }).success).toBe(true);
  });

  it(`rejects more than ${MAX_REPORT_MONTHS} months`, () => {
    expect(parse({ from: '2025-11', to: '2026-11' }).success).toBe(false);
  });

  it('rejects from after to', () => {
    expect(parse({ from: '2026-11', to: '2026-05' }).success).toBe(false);
  });

  it('rejects malformed months', () => {
    expect(parse({ from: '2026-13', to: '2026-11' }).success).toBe(false);
    expect(parse({ from: 'abc' }).success).toBe(false);
    expect(parse({ from: ['2026-10', '2026-09'], to: '2026-11' }).success).toBe(false);
  });
});
