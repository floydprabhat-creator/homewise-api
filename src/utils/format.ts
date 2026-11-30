import { toPaise } from './money.js';

const withPaise = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dayFormat = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('en-IN', { month: 'long', timeZone: 'UTC' });

/** ₹2,315.00 or ₹1,250.50: always two decimals, never rounded to whole rupees. For notification and email text. */
export function formatINR(value: string | number) {
  const paise = toPaise(value);
  if (!Number.isFinite(paise)) return '₹0.00';
  return `${paise < 0 ? '-' : ''}₹${withPaise.format(Math.abs(paise) / 100)}`;
}

/** "October" for 2026-10. */
export function monthName(month: string) {
  return monthFormat.format(new Date(`${month}-01T00:00:00Z`));
}

/** "10 Nov" for 2026-11-10. */
export function formatDay(date: string) {
  return dayFormat.format(new Date(`${date}T00:00:00Z`));
}
