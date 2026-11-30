import { describe, expect, it } from 'vitest';
import { formatINR } from './format.js';

describe('formatINR (notification and email text)', () => {
  it('always shows two decimals, even for whole rupees', () => {
    expect(formatINR('2315')).toBe('₹2,315.00');
    expect(formatINR(0)).toBe('₹0.00');
    expect(formatINR('1250.5')).toBe('₹1,250.50');
    expect(formatINR('0.05')).toBe('₹0.05');
  });

  it('keeps the paise instead of rounding to whole rupees', () => {
    expect(formatINR('999.99')).toBe('₹999.99');
    expect(formatINR('1500.01')).toBe('₹1,500.01');
  });

  it('uses Indian digit grouping', () => {
    expect(formatINR('100000')).toBe('₹1,00,000.00');
    expect(formatINR('1234567.89')).toBe('₹12,34,567.89');
    expect(formatINR('9999999999.99')).toBe('₹9,99,99,99,999.99');
  });

  it('puts the minus sign before the symbol', () => {
    expect(formatINR('-250.5')).toBe('-₹250.50');
    expect(formatINR(-2000)).toBe('-₹2,000.00');
  });

  it('shows ₹0.00 for text that is not a number', () => {
    expect(formatINR('abc')).toBe('₹0.00');
  });
});
