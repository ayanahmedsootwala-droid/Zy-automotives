/**
 * Format a numeric value into Pakistani units:
 *   < 1,000       → raw number
 *   < 100,000     → X Thousand
 *   < 10,000,000  → X Lac
 *   >= 10,000,000 → X Crore
 *
 * Example: 150000 → "1.5 Lac"
 */
export function formatPakistaniUnit(value: number | string | null | undefined): string {
  if (value == null) return '';
  const num = typeof value === 'string' ? parseFloat(value.replace(/,/g, '')) : value;
  if (isNaN(num) || num === 0) return '0';

  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';

  if (abs < 1_000) {
    return `${sign}${abs}`;
  }
  if (abs < 100_000) {
    const v = abs / 1_000;
    return `${sign}${v % 1 === 0 ? v : v.toFixed(1)} Thousand`;
  }
  if (abs < 10_000_000) {
    const v = abs / 100_000;
    return `${sign}${v % 1 === 0 ? v : v.toFixed(1)} Lac`;
  }
  const v = abs / 10_000_000;
  return `${sign}${v % 1 === 0 ? v : v.toFixed(1)} Crore`;
}

/**
 * React-friendly formatter that strips non-digits from input
 * and returns a clean numeric string.
 */
export function sanitizeNumericInput(raw: string): string {
  return raw.replace(/[^0-9.]/g, '');
}
