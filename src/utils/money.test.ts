import { describe, expect, it } from 'vitest';
import { allocatePaise, fromPaise, percentOf, toHundredths, toPaise } from './money.js';

describe('money', () => {
  it('toPaise avoids float drift', () => {
    expect(toPaise('0.30')).toBe(30);
    expect(toPaise('1234.56')).toBe(123456);
    expect(toPaise('19.99')).toBe(1999);
  });

  it('sums of small amounts stay exact', () => {
    let total = 0;
    for (let i = 0; i < 10; i++) total += toPaise('0.10');
    expect(fromPaise(total)).toBe('1.00');
  });

  it('toPaise reads the digits exactly, so a half paisa rounds up (BUG-018)', () => {
    expect(toPaise('1.005')).toBe(101);
    expect(toPaise('1.004')).toBe(100);
    expect(toPaise('8.995')).toBe(900);
    expect(toPaise('0.1')).toBe(10);
  });

  it('toPaise handles whole numbers, numbers, signs, spaces and exponent notation', () => {
    expect(toPaise('1500')).toBe(150000);
    expect(toPaise(1250.5)).toBe(125050);
    expect(toPaise('-2.50')).toBe(-250);
    expect(toPaise('  19.99 ')).toBe(1999);
    expect(toPaise('.5')).toBe(50);
    expect(toPaise('1e3')).toBe(100000);
    expect(toPaise('9999999999.99')).toBe(999999999999);
  });

  it('toPaise is NaN for text that is not money', () => {
    expect(toPaise('abc')).toBeNaN();
    expect(toPaise('')).toBeNaN();
  });

  it('fromPaise formats two decimals, including negatives and zero', () => {
    expect(fromPaise(123450)).toBe('1234.50');
    expect(fromPaise(5)).toBe('0.05');
    expect(fromPaise(0)).toBe('0.00');
    expect(fromPaise(-250)).toBe('-2.50');
  });

  it('fromPaise is exact for large amounts', () => {
    expect(fromPaise(999999999999)).toBe('9999999999.99');
    expect(fromPaise(100000050)).toBe('1000000.50');
  });

  it('percentOf rounds to one decimal and is null for a zero whole', () => {
    expect(percentOf(1, 3)).toBe(33.3);
    expect(percentOf(2, 3)).toBe(66.7);
    expect(percentOf(1, 8)).toBe(12.5);
    expect(percentOf(5, 0)).toBeNull();
  });

  it('toHundredths makes 33.33 + 33.33 + 33.34 exactly 100%', () => {
    expect(toHundredths(33.33) + toHundredths(33.33) + toHundredths(33.34)).toBe(10000);
  });

  describe('allocatePaise', () => {
    const sum = (a: number[]) => a.reduce((t, x) => t + x, 0);

    it('splits evenly when the shares are exact', () => {
      expect(allocatePaise(1000000, [5000, 3000, 2000])).toEqual([500000, 300000, 200000]);
    });

    it('adds up to the total when the parts do not divide into whole paise (BUG-016)', () => {
      // 1,00,000.50 at 50 / 35 / 15: 50,000.25 + 35,000.175 + 15,000.075
      const parts = allocatePaise(10000050, [5000, 3500, 1500]);
      expect(sum(parts)).toBe(10000050);
      expect(parts).toEqual([5000025, 3500018, 1500007]);
    });

    it('gives the leftover paisa to the largest remainder, earlier part first on a tie', () => {
      expect(allocatePaise(100, [3333, 3333, 3334])).toEqual([33, 33, 34]);
      expect(allocatePaise(1, [5000, 5000])).toEqual([1, 0]);
    });

    it('always adds up to the total, whatever the amount and split', () => {
      for (const total of [1, 7, 99, 10001, 12345678, 999999999999]) {
        for (const split of [[3333, 3333, 3334], [5000, 3500, 1500], [10000, 0, 0], [3333, 3334, 3333], [1, 1, 9998]]) {
          expect(sum(allocatePaise(total, split)), `${total} ${split}`).toBe(total);
        }
      }
    });

    it('handles a zero total and zero shares', () => {
      expect(allocatePaise(0, [5000, 5000])).toEqual([0, 0]);
      expect(allocatePaise(100, [10000, 0])).toEqual([100, 0]);
    });
  });
});
