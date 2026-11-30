import { describe, expect, it } from 'vitest';
import { toPaise } from '../../utils/money.js';
import { computeUsage } from './usage.js';

const budget = {
  totalAmount: '10000',
  allocations: { ESSENTIALS: 50, LIFESTYLE: 30, SAVINGS: 20 },
  targets: [{ categoryId: 'c1', name: 'Investments', percent: 10 }],
};
type Budget = typeof budget;

const usage = (spent: string, byBucket: { bucket: 'ESSENTIALS' | 'LIFESTYLE' | 'SAVINGS'; spent: string }[] = [], byTargetCategory: { categoryId: string; spent: string }[] = [], b: Budget | null = budget) =>
  computeUsage('2026-11', b, { total: spent, byBucket, byTargetCategory }, { total: '0', count: 0 });

const bucket = (u: ReturnType<typeof usage>, name: string) => u.buckets.find((x) => x.bucket === name)!;

describe('computeUsage', () => {
  it('with no budget everything is null and the state is OK', () => {
    const u = usage('500', [], [], null);
    expect(u.totalBudget).toBeNull();
    expect(u.remaining).toBeNull();
    expect(u.state).toBe('OK');
  });

  it('overall state: OK below 80%, WARNING at 80%, EXCEEDED at 100%', () => {
    expect(usage('7999.99').state).toBe('OK');
    expect(usage('8000').state).toBe('WARNING');
    expect(usage('10000').state).toBe('EXCEEDED');
    expect(usage('10000.01').state).toBe('EXCEEDED');
  });

  it('bucket limits come from the allocation percentages', () => {
    const u = usage('0');
    expect(bucket(u, 'ESSENTIALS').limit).toBe('5000.00');
    expect(bucket(u, 'LIFESTYLE').limit).toBe('3000.00');
  });

  it('Essentials warns at 80% of its own quota', () => {
    expect(bucket(usage('4000', [{ bucket: 'ESSENTIALS', spent: '4000' }]), 'ESSENTIALS').state).toBe('WARNING');
  });

  it('Savings never warns; reaching its share is TARGET_REACHED', () => {
    expect(bucket(usage('3000', [{ bucket: 'SAVINGS', spent: '3000' }]), 'SAVINGS').state).toBe('TARGET_REACHED');
    expect(bucket(usage('1900', [{ bucket: 'SAVINGS', spent: '1900' }]), 'SAVINGS').state).toBe('OK');
  });

  it('a zero-limit bucket is EXCEEDED only when something is spent in it', () => {
    const b: Budget = { ...budget, allocations: { ESSENTIALS: 100, LIFESTYLE: 0, SAVINGS: 0 }, targets: [] };
    expect(bucket(usage('50', [{ bucket: 'LIFESTYLE', spent: '50' }], [], b), 'LIFESTYLE').state).toBe('EXCEEDED');
    expect(bucket(usage('0', [], [], b), 'LIFESTYLE').state).toBe('OK');
  });

  it('remaining and available subtract spent and committed bills', () => {
    const u = computeUsage('2026-11', budget, { total: '2500.50', byBucket: [], byTargetCategory: [] }, { total: '1000', count: 2 });
    expect(u.remaining).toBe('7499.50');
    expect(u.available).toBe('6499.50');
  });

  it('remaining is negative when overspent', () => {
    expect(usage('12000').remaining).toBe('-2000.00');
  });

  it('a savings target is reached exactly at its share, compared in paise', () => {
    expect(usage('1000', [], [{ categoryId: 'c1', spent: '1000' }]).targets[0]!.reached).toBe(true);
    expect(usage('999.99', [], [{ categoryId: 'c1', spent: '999.99' }]).targets[0]!.reached).toBe(false);
  });

  it('a 0% target is never reached', () => {
    const b: Budget = { ...budget, targets: [{ categoryId: 'c1', name: 'x', percent: 0 }] };
    expect(usage('0', [], [], b).targets[0]!.reached).toBe(false);
  });

  it('bucket limits of a 33.33 / 33.33 / 33.34 split add up to the total', () => {
    const b: Budget = { totalAmount: '100', allocations: { ESSENTIALS: 33.33, LIFESTYLE: 33.33, SAVINGS: 33.34 }, targets: [] };
    const sum = usage('0', [], [], b).buckets.reduce((t, x) => t + toPaise(x.limit), 0);
    expect(sum).toBe(10000);
  });

  // BUG-016: each limit is rounded separately, so odd-paise totals can add up to 1 paisa too much.
  it.fails('bucket limits of 1,00,000.50 split 50/35/15 add up to the total', () => {
    const b: Budget = { totalAmount: '100000.50', allocations: { ESSENTIALS: 50, LIFESTYLE: 35, SAVINGS: 15 }, targets: [] };
    const sum = usage('0', [], [], b).buckets.reduce((t, x) => t + toPaise(x.limit), 0);
    expect(sum).toBe(10000050);
  });
});
