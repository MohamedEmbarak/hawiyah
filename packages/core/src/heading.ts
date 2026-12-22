/** The level of a heading that a component prints: `h1` to `h6`. */
export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** The level of a title that need not be a heading: `false` prints it as plain text. */
export type HeadingLevelOption = HeadingLevel | false;

/** The level a component renders: `value` as a whole number from 1 to 6, or `fallback`, the component's own default,
 * when it is not a number. `nested` counts the headings of the same component above this one; no result passes 6. */
export function normalizeHeadingLevel(value: number | string | null | undefined, fallback: HeadingLevel, nested = 0): HeadingLevel {
  const given = typeof value === 'string' && !value.trim() ? NaN : Number(value ?? NaN);
  const level = Number.isNaN(given) ? fallback : Math.max(1, Math.trunc(given));
  return Math.min(6, level + nested) as HeadingLevel;
}
