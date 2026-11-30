import { z } from 'zod';
import { monthSchema } from '../../domain/common.schemas.js';
import { addMonths, currentMonthIST } from '../../utils/dates.js';

export const MAX_REPORT_MONTHS = 12;
const DEFAULT_REPORT_MONTHS = 6;

/** Default: the last 6 months, ending with the current IST month. YYYY-MM strings compare as text. */
export const spendingReportQuerySchema = z
  .object({ from: monthSchema.optional(), to: monthSchema.optional() })
  .transform(({ from, to }) => {
    const end = to ?? currentMonthIST();
    return { from: from ?? addMonths(end, 1 - DEFAULT_REPORT_MONTHS), to: end };
  })
  .refine((q) => q.from <= q.to && q.to <= addMonths(q.from, MAX_REPORT_MONTHS - 1), {
    message: `Choose a range of 1 to ${MAX_REPORT_MONTHS} months`,
    path: ['from'],
  });
