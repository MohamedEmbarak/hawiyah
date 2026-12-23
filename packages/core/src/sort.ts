import { requireLocale } from './locale.js';

/** What a row is sorted by. Nothing (`null` or `undefined`) and an invalid date stand last in both directions. */
export type SortValue = string | number | Date | null | undefined;

const read = <T extends object>(row: T, by: keyof T | string | ((row: T) => SortValue)): unknown => {
  const value: unknown = typeof by === 'function' ? by(row) : row[by as keyof T];
  if (!(value instanceof Date)) return value;
  const time = value.getTime();
  return Number.isNaN(time) ? null : time;
};

/** Immutable, stable, locale-aware sort by the value under a key, or by what a function returns for a row. Numbers and dates
 * compare as numbers, everything else as text. Missing values and invalid dates sort last in either direction.
 * `locale` is the caller's BCP 47 tag for Intl.Collator; there is no default and a missing one throws a TypeError. */
export function sortRows<T extends object>(rows: readonly T[], by: keyof T | string | ((row: T) => SortValue), direction: 'ascending' | 'descending', locale: string | string[]): T[] {
  requireLocale('sortRows', locale);
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  return rows.map((row, index) => ({ row, index, value: read(row, by) })).sort((a, b) => {
    const left = a.value;
    const right = b.value;
    if (left == null && right != null) return 1;
    if (right == null && left != null) return -1;
    const comparison = typeof left === 'number' && typeof right === 'number'
      ? (Number.isNaN(left) ? 0 : left) - (Number.isNaN(right) ? 0 : right)
      : collator.compare(String(left ?? ''), String(right ?? ''));
    return (direction === 'ascending' ? comparison : -comparison) || a.index - b.index;
  }).map(({ row }) => row);
}
