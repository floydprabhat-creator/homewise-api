import { BUCKETS, type Bucket } from '../../domain/constants.js';
import type { AuthContext } from '../../utils/auth.js';
import { addMonths, monthRange } from '../../utils/dates.js';
import * as usageRepository from '../budgets/usage.repository.js';
import * as reportsRepository from './reports.repository.js';

/** Spending for a range of months, grouped by member, category and month. Read only. */
export async function getSpendingReport(auth: AuthContext, fromMonth: string, toMonth: string) {
  const from = monthRange(fromMonth).start;
  const to = monthRange(toMonth).end;

  const [byMember, byCategory, monthRows] = await Promise.all([
    reportsRepository.sumByMember(auth.householdId, from, to),
    usageRepository.sumByCategory(auth.householdId, from, to),
    reportsRepository.sumByMonthAndBucket(auth.householdId, from, to),
  ]);

  // Every month in the range appears, even with nothing spent, so the bar chart has no gaps.
  const byMonth: ({ month: string } & Record<Bucket, string>)[] = [];
  for (let month = fromMonth; month <= toMonth; month = addMonths(month, 1)) {
    const entry = { month } as { month: string } & Record<Bucket, string>;
    for (const bucket of BUCKETS) {
      entry[bucket] = monthRows.find((r) => r.month === month && r.bucket === bucket)?.spent ?? '0.00';
    }
    byMonth.push(entry);
  }

  return { from: fromMonth, to: toMonth, byMember, byCategory, byMonth };
}
