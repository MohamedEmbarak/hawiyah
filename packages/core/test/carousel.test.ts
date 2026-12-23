import { describe, expect, it } from 'vitest';
import { getCarouselState, getCarouselVisible } from '../src/internal.js';

describe('getCarouselState', () => {
  const arrows = (index: number, total: number, visible: number, loop = false) => { const { previous, next } = getCarouselState(index, total, visible, loop); return [previous, next]; };
  it('[carousel-swipe] the arrows lead one slide on, and with loop past the end', () => {
    expect(getCarouselState(1, 3, 1, false)).toEqual({ index: 1, visible: 1, starts: [0, 1, 2], page: 1, previous: 0, next: 2 });
    expect([arrows(0, 3, 1), arrows(2, 3, 1)]).toEqual([[undefined, 1], [1, undefined]]); expect([arrows(0, 3, 1, true), arrows(2, 3, 1, true)]).toEqual([[2, 1], [1, 0]]);
  });
  it('[carousel-swipe] an index outside of the row stands at its end, and a row of one or none leads nowhere', () => {
    expect([1.9, Number.NaN, Infinity, -4, 999].map(index => getCarouselState(index, 3, 1, false).index)).toEqual([1, 0, 0, 0, 2]);
    expect([getCarouselState(3, 0, 1, true), getCarouselState(3, 1, 1, true)]).toEqual([{ index: 0, visible: 1, starts: [], page: 0, previous: undefined, next: undefined }, { index: 0, visible: 1, starts: [0], page: 0, previous: undefined, next: undefined }]);
  });
  it('[carousel-slides-per-view] a page ends with the last slide, and between two pages the arrows lead to the ones beside', () => {
    expect([getCarouselState(0, 7, 3, false).starts, getCarouselState(0, 6, 3, false).starts, getCarouselState(0, 5, 4, false).starts, getCarouselState(0, 2, 3, false).starts]).toEqual([[0, 3, 4], [0, 3], [0, 1], [0]]);
    expect(getCarouselState(6, 7, 3, false)).toEqual({ index: 4, visible: 3, starts: [0, 3, 4], page: 2, previous: 3, next: undefined }); expect([getCarouselState(1, 7, 3, false).page, ...arrows(1, 7, 3)]).toEqual([0, 0, 3]); expect(arrows(4, 7, 3, true)).toEqual([3, 0]); expect(arrows(0, 3, 3, true)).toEqual([undefined, undefined]);
  });
  it('[carousel-slides-per-view] shows as many slides as there is room for, and never more than the application asks for', () => {
    expect([getCarouselVisible(3), getCarouselVisible(3, 2), getCarouselVisible(2, 4), getCarouselVisible(1, 4)]).toEqual([3, 2, 2, 1]); expect([0, 9, 2.7, Number.NaN].map(count => getCarouselVisible(count))).toEqual([1, 4, 2, 1]);
  });
});
