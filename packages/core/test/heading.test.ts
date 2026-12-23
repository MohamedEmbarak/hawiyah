import { describe, expect, it } from 'vitest';
import { normalizeHeadingLevel } from '../src/internal.js';

describe('normalizeHeadingLevel', () => {
  it('[HEADING-01] keeps 1 to 6, limits other numbers and falls back for anything that is not a number', () => {
    expect([1, 2, 3, 4, 5, 6].map(level => normalizeHeadingLevel(level, 3))).toEqual([1, 2, 3, 4, 5, 6]);
    expect([0, -4, 7, 40, Infinity, -Infinity].map(level => normalizeHeadingLevel(level, 3))).toEqual([1, 1, 6, 6, 6, 1]);
    expect([2.9, '4', ' 5 '].map(level => normalizeHeadingLevel(level, 3))).toEqual([2, 4, 5]);
    expect([undefined, null, NaN, '', '  ', 'two'].map(level => normalizeHeadingLevel(level, 3))).toEqual([3, 3, 3, 3, 3, 3]);
  });
  it('[HEADING-02] puts the headings inside a component one level deeper, never beyond 6', () => {
    expect([1, 2, 5, 6, 9].map(level => normalizeHeadingLevel(level, 2, 1))).toEqual([2, 3, 6, 6, 6]);
    expect(normalizeHeadingLevel(undefined, 2, 1)).toBe(3);
    expect(normalizeHeadingLevel(undefined, 6, 1)).toBe(6);
  });
});
