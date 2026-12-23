import { requireLocale } from './locale.js';

/** Immutable, stable, locale-aware sort. Missing values sort last in either direction.
 * `locale` is the caller's BCP 47 tag for Intl.Collator; there is no default and a missing one throws a TypeError. */
export function sortRows<T extends object>(rows: readonly T[], key: keyof T | string, direction: 'ascending' | 'descending', locale: string | string[]): T[] {
  requireLocale('sortRows', locale);
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  return rows.map((row, index) => ({ row, index })).sort((a, b) => {
    const left = a.row[key as keyof T];
    const right = b.row[key as keyof T];
    if (left == null && right != null) return 1;
    if (right == null && left != null) return -1;
    const comparison = typeof left === 'number' && typeof right === 'number'
      ? (Number.isNaN(left) ? 0 : left) - (Number.isNaN(right) ? 0 : right)
      : collator.compare(String(left ?? ''), String(right ?? ''));
    return (direction === 'ascending' ? comparison : -comparison) || a.index - b.index;
  }).map(({ row }) => row);
}
