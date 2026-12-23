import { afterEach, describe, expect, it } from 'vitest';
import { focusRevealedItem, getBreadcrumbTrail } from '../src/internal.js';

const trail = (count: number, more: Record<number, object> = {}) => Array.from({ length: count }, (_, index) => ({ href: index < count - 1 ? `/${index}` : undefined, ...more[index] }));
afterEach(() => { document.body.replaceChildren(); });

describe('getBreadcrumbTrail', () => {
  it('[breadcrumb-truncation] shortens above five items, and has a short form for medium widths from four', () => {
    const read = (count: number) => { const { middle, truncated } = getBreadcrumbTrail(trail(count)); return [middle.join(), truncated]; };
    expect([1, 2, 3, 4, 5, 6, 7].map(read)).toEqual([['', false], ['', false], ['', false], ['1,2', false], ['1,2,3', false], ['1,2,3,4', true], ['1,2,3,4,5', true]]);
  });
  it('[breadcrumb-truncation] takes another limit, of at least two, and none at all', () => {
    const read = (count: number, visibleItems: number | false) => { const { middle, truncated } = getBreadcrumbTrail(trail(count), visibleItems); return [middle.join(), truncated]; };
    expect(read(4, 3)).toEqual(['1,2', true]); expect(read(3, 2)).toEqual(['1', true]); expect(read(3, 0)).toEqual(['1', true]); expect(read(2, 1)).toEqual(['', false]); expect(read(8, 10)).toEqual(['1,2,3,4,5,6', false]); expect(read(6, Number.NaN)).toEqual(['1,2,3,4', true]); expect(read(9, false)).toEqual(['', false]);
  });
  it('[breadcrumb-truncation] an expanded trail hides nothing, and neither the current page nor one after it is ever hidden', () => {
    expect(getBreadcrumbTrail(trail(8), 5, true)).toEqual({ current: 7, parent: 6, middle: [], truncated: false }); expect(getBreadcrumbTrail(trail(7, { 3: { current: true } }))).toEqual({ current: 3, parent: 2, middle: [1, 2], truncated: true });
    expect(getBreadcrumbTrail(trail(3, { 1: { current: true } }), 2)).toMatchObject({ middle: [], truncated: false }); expect(getBreadcrumbTrail([])).toEqual({ current: -1, parent: -1, middle: [], truncated: false });
  });
  it('[breadcrumb-back-link] the parent is the nearest item before the current one that is a link', () => {
    const parent = (items: Parameters<typeof getBreadcrumbTrail>[0]) => getBreadcrumbTrail(items).parent;
    expect(parent(trail(4))).toBe(2); expect(parent(trail(4, { 2: { disabled: true } }))).toBe(1); expect(parent(trail(4, { 1: { href: undefined }, 2: { href: undefined } }))).toBe(0); expect(parent(trail(4, { 1: { current: true } }))).toBe(0);
    expect(parent(trail(3, { 0: { href: undefined }, 1: { disabled: true } }))).toBe(-1); expect(parent(trail(1))).toBe(-1); expect(parent(trail(3, { 0: { current: true } }))).toBe(-1);
  });
});

it('[breadcrumb-truncation] the focus goes to the first revealed link, to the next one, or back to the one before', () => {
  const focused = (markup: string) => { document.body.innerHTML = `<ol>${markup}</ol>`; focusRevealedItem(document.querySelector('ol')!); return document.activeElement?.textContent; }; const link = (text: string) => `<li><a href="/${text}">${text}</a></li>`, text = '<li><span>Text</span></li>';
  expect(focused(link('a') + link('b') + link('c') + text)).toBe('b'); expect(focused(link('a') + text + text + link('d'))).toBe('d'); expect(focused(link('a') + text + text)).toBe('a'); expect(focused(text + text)).toBe('TextText');
});
