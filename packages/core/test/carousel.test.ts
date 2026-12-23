import { describe, expect, it } from 'vitest';
import { getCarouselState } from '../src/internal.js';

describe('getCarouselState', () => {
  const arrows = (index: number, total: number, visible: number, loop = false) => { const { previous, next } = getCarouselState(index, total, visible, loop); return [previous, next]; };
  it('[carousel-swipe] the arrows lead one slide on, and with loop past the end', () => {
    expect(getCarouselState(1, 3, 1, false)).toEqual({ index: 1, starts: [0, 1, 2], page: 1, previous: 0, next: 2 });
    expect([arrows(0, 3, 1), arrows(2, 3, 1)]).toEqual([[undefined, 1], [1, undefined]]); expect([arrows(0, 3, 1, true), arrows(2, 3, 1, true)]).toEqual([[2, 1], [1, 0]]);
  });
  it('[carousel-swipe] an index outside of the row stands at its end, and a row of one or none leads nowhere', () => {
    expect([1.9, Number.NaN, Infinity, -4, 999].map(index => getCarouselState(index, 3, 1, false).index)).toEqual([1, 0, 0, 0, 2]);
    expect([getCarouselState(3, 0, 1, true), getCarouselState(3, 1, 1, true)]).toEqual([{ index: 0, starts: [], page: 0, previous: undefined, next: undefined }, { index: 0, starts: [0], page: 0, previous: undefined, next: undefined }]);
  });
});
