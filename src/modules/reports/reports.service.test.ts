import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as usageRepository from '../budgets/usage.repository.js';
import * as reportsRepository from './reports.repository.js';
import { getSpendingReport } from './reports.service.js';

vi.mock('./reports.repository.js');
vi.mock('../budgets/usage.repository.js');

const auth = { userId: 'u1', householdId: 'h1', role: 'HEAD' as const };

beforeEach(() => {
  vi.mocked(reportsRepository.sumByMember).mockReset();
  vi.mocked(reportsRepository.sumByMonthAndBucket).mockReset();
  vi.mocked(usageRepository.sumByCategory).mockReset();
});

describe('getSpendingReport', () => {
  it('queries the whole range: first day of the first month to the first day after the last', async () => {
    vi.mocked(reportsRepository.sumByMember).mockResolvedValue([]);
    vi.mocked(reportsRepository.sumByMonthAndBucket).mockResolvedValue([]);
    vi.mocked(usageRepository.sumByCategory).mockResolvedValue([]);

    await getSpendingReport(auth, '2026-10', '2026-12');

    expect(reportsRepository.sumByMember).toHaveBeenCalledWith('h1', '2026-10-01', '2027-01-01');
    expect(usageRepository.sumByCategory).toHaveBeenCalledWith('h1', '2026-10-01', '2027-01-01');
  });

  it('lists every month in the range, with zeros where nothing was spent', async () => {
    vi.mocked(reportsRepository.sumByMember).mockResolvedValue([]);
    vi.mocked(usageRepository.sumByCategory).mockResolvedValue([]);
    vi.mocked(reportsRepository.sumByMonthAndBucket).mockResolvedValue([
      { month: '2026-11', bucket: 'ESSENTIALS', spent: '1250.50' },
      { month: '2026-12', bucket: 'SAVINGS', spent: '300.00' },
    ]);

    const report = await getSpendingReport(auth, '2026-10', '2027-01');

    expect(report.byMonth).toEqual([
      { month: '2026-10', ESSENTIALS: '0.00', LIFESTYLE: '0.00', SAVINGS: '0.00' },
      { month: '2026-11', ESSENTIALS: '1250.50', LIFESTYLE: '0.00', SAVINGS: '0.00' },
      { month: '2026-12', ESSENTIALS: '0.00', LIFESTYLE: '0.00', SAVINGS: '300.00' },
      { month: '2027-01', ESSENTIALS: '0.00', LIFESTYLE: '0.00', SAVINGS: '0.00' },
    ]);
  });

  it('passes members (including former ones) and categories through unchanged', async () => {
    const members = [{ userId: 'u1', name: 'Asha', isFormerMember: false, spent: '10.00' }, { userId: 'u2', name: 'Ravi', isFormerMember: true, spent: '5.00' }];
    const categories = [{ categoryId: 'c1', name: 'Groceries', bucket: 'ESSENTIALS' as const, spent: '15.00' }];
    vi.mocked(reportsRepository.sumByMember).mockResolvedValue(members);
    vi.mocked(usageRepository.sumByCategory).mockResolvedValue(categories);
    vi.mocked(reportsRepository.sumByMonthAndBucket).mockResolvedValue([]);

    const report = await getSpendingReport(auth, '2026-11', '2026-11');

    expect(report.byMember).toEqual(members);
    expect(report.byCategory).toEqual(categories);
    expect(report.from).toBe('2026-11');
    expect(report.to).toBe('2026-11');
  });
});
