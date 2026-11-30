/** Percent values carry 2 decimals; compare them as integer hundredths to avoid float drift. */
export function toHundredths(value: number | string): number {
  return Math.round(Number(value) * 100);
}

/**
 * Money as integer paise, so sums and differences never pick up float error. The text is read digit
 * by digit instead of being multiplied as a float: "1.005" would otherwise come out as 100. Anything
 * past the second decimal only matters for rounding half a paisa up.
 */
export function toPaise(value: string | number): number {
  let text = typeof value === 'number' ? String(value) : value.trim();
  if (/e/i.test(text)) text = Number(text).toFixed(8); // 1e-7 style numbers
  const match = /^([+-])?(\d*)(?:\.(\d*))?$/.exec(text);
  if (!match || (!match[2] && !match[3])) return Number.NaN;
  const fraction = match[3] ?? '';
  const paise = Number(match[2] || '0') * 100 + Number((fraction + '00').slice(0, 2));
  const roundedUp = fraction.length > 2 && Number(fraction[2]) >= 5 ? 1 : 0;
  return (match[1] === '-' ? -1 : 1) * (paise + roundedUp);
}

/** Integer paise back to the API's money string, e.g. 123450 → "1234.50". Exact, no float formatting. */
export function fromPaise(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/**
 * Splits `totalPaise` by percentages given as hundredths of a percent (50% is 5000), so the parts add
 * up to exactly the total. Each part is rounded down, then the paise left over go one each to the
 * parts with the largest remainders (ties go to the earlier part). Rounding each part on its own
 * can leave the sum a paisa over or under: 35% of 1,00,000.50 is 35,000.175.
 */
export function allocatePaise(totalPaise: number, hundredths: number[]): number[] {
  const total = BigInt(totalPaise);
  const exact = hundredths.map((h) => total * BigInt(h));
  const parts = exact.map((n) => n / 10000n);
  const remainders = exact.map((n) => n % 10000n);
  const target = (total * BigInt(hundredths.reduce((sum, h) => sum + h, 0))) / 10000n;
  let left = Number(target - parts.reduce((sum, p) => sum + p, 0n));

  const order = remainders.map((r, i) => ({ r, i })).sort((a, b) => (a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1));
  const result = parts.map(Number);
  for (const { i } of order) {
    if (left <= 0) break;
    result[i]! += 1;
    left -= 1;
  }
  return result;
}

/** `part` as a percentage of `whole`, rounded to one decimal; null when `whole` is 0. */
export function percentOf(part: number, whole: number): number | null {
  if (whole === 0) return null;
  return Math.round((part * 1000) / whole) / 10;
}
