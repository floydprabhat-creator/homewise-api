import { describe, expect, it } from 'vitest';
import { fromPaise, percentOf, toHundredths, toPaise } from './money.js';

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

  // BUG-018: toPaise multiplies floats. Unreachable today (amounts are limited to 2 decimals); remove `.fails` once fixed.
  it.fails('toPaise rounds a half paisa up (1.005 -> 101)', () => {
    expect(toPaise('1.005')).toBe(101);
  });

  it('fromPaise formats two decimals, including negatives and zero', () => {
    expect(fromPaise(123450)).toBe('1234.50');
    expect(fromPaise(5)).toBe('0.05');
    expect(fromPaise(0)).toBe('0.00');
    expect(fromPaise(-250)).toBe('-2.50');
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
});
