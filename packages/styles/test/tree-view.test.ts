import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

/* The rows of a tree: where a label starts, how high a row is and what it looks like while it is selected, under the pointer,
   pressed, focused and unavailable. The rows and the tree in the markup carry no size of their own. */

/** The smallest distance of two fills that is seen, see look.ts. */
const seen = 3.9;
const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark'), palette('custom', 'light', [], { '--hw-color-primary': '#1d4ed8', '--hw-color-primary-text': '#1e40af' })];
const toggle = '<button class="hw-tree-toggle"><span class="hw-icon" data-icon="arrow-down-01"></span></button>';
/** One row of the tree. A row of authored markup may have no class. */
const row = (state = '', { level = 1, branch = false, plain = false, dir = 'ltr' } = {}) => {
  document.body.innerHTML = `<div dir="${dir}"><ul class="hw-tree-view" role="tree"><li ${plain ? '' : 'class="hw-tree-item"'} role="treeitem" style="--hw-tree-depth: ${level - 1}" ${state}>${branch ? toggle : ''}<span ${plain ? 'data-hw-tree-label' : 'class="hw-tree-label"'}>Files</span></li></ul></div>`;
  return document.querySelector('li')!;
};
/** A length of calc(), rem and px in pixels. */
const pixels = (value: string): number => Number(new Function(`return ${value.replaceAll('calc', '').replace(/([\d.]+)rem/g, '($1 * 16)').replaceAll('px', '')}`)());
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`);
  const box = (element: Element) => ({ fill: look.style(element, 'background-color'), text: look.style(element, 'color'), weight: look.style(element, 'font-weight') });

  it('[look-n7] the labels of the first three levels start at 44, 64 and 84px, with and without a toggle', () => {
    for (const plain of [false, true]) for (const branch of [false, true]) expect([1, 2, 3].map(level => {
      const item = row('', { level, branch, plain });
      // --hw-tree-depth stands in the style attribute, which the sheets do not know.
      const start = pixels(look.style(item, 'padding-inline-start').replace(/var\([^)]*\)|(?<=\+ )0(?= \*)/, String(level - 1)));
      const button = item.querySelector('button'); if (!button) return start;
      // The toggle goes back by its own width and the space beside it, and the label follows in the same place.
      expect([pixels(look.style(button, 'min-inline-size')), pixels(look.style(item, 'gap'))]).toEqual([28, 8]);
      return start + pixels(look.style(button, 'margin-inline-start')) + 28 + 8;
    }), `${plain} ${branch}`).toEqual([44, 64, 84]);
  });
  it('[look-n7] every row is at least 40px high, its padding included, and a long label wraps beside the toggle', () => {
    const item = row('', { branch: true }); expect([look.style(item, 'box-sizing'), pixels(look.style(item, 'min-block-size')), look.style(item, 'flex-wrap')]).toEqual(['border-box', 40, '']);
    const label = item.querySelector(':scope > span')!; expect([look.style(label, 'flex'), look.style(label, 'min-inline-size'), look.style(label, 'overflow-wrap')]).toEqual(['1', '0', 'anywhere']);
  });
  it('[look-n7] the selected row is seen by its fill and its weight, and its label stays readable', () => {
    const rest = box(row()), selected = box(row('aria-selected="true"'));
    expect(selected.fill).toBe(color('primary-subtle-hover')); expect(look.distance(selected.fill)).toBeGreaterThanOrEqual(seen); expect(look.ratio(selected.text, selected.fill)).toBeGreaterThanOrEqual(4.5);
    expect([rest.weight, selected.weight]).toEqual(['', look.token('weight-semibold')]);
    for (const state of ['hover', 'hover active']) expect(box(row(`aria-selected="true" data-is="${state}"`)), state).toEqual(selected);
  });
  it('[look-n7] a row answers to the pointer and to a press, and an unavailable one does not', () => {
    const rest = box(row()), hover = box(row('data-is="hover"')), pressed = box(row('data-is="hover active focus-visible"'));
    expect([rest.fill, hover.fill, pressed.fill]).toEqual(['', color('surface-hover'), color('action-outline-active')]); expect(look.distance(pressed.fill, hover.fill)).toBeGreaterThanOrEqual(seen);
    for (const { text, fill } of [hover, pressed]) expect(look.ratio(text, fill)).toBeGreaterThanOrEqual(4.5);
    const off = box(row('aria-disabled="true"')); expect(off.text).toBe(color('on-disabled')); for (const state of ['hover', 'hover active']) expect(box(row(`aria-disabled="true" data-is="${state}"`)), state).toEqual(off);
  });
  it('[look-n7] the toggle can be told from its row, also under the pointer, and its arrow from both', () => {
    for (const state of ['', 'aria-selected="true"']) {
      const item = row(`${state} data-is="hover"`, { branch: true }), button = item.querySelector('button')!; button.setAttribute('data-is', 'hover');
      expect(look.distance(look.style(button, 'background-color'), look.style(item, 'background-color')), state).toBeGreaterThanOrEqual(seen); expect(look.ratio(look.style(button, 'color'), look.style(button, 'background-color')), state).toBeGreaterThanOrEqual(3);
      const still = row(state, { branch: true }); expect(look.ratio(look.style(still.querySelector('button')!, 'color'), look.style(still, 'background-color') || 'transparent'), state).toBeGreaterThanOrEqual(3);
    }
  });
  it('[look-n7] the ring of the focus lies inside the row and is seen on every fill', () => {
    for (const state of ['', 'aria-selected="true"']) { const item = row(`${state} data-is="focus-visible focus"`); expect(['outline-style', 'outline-width', 'outline-offset'].map(name => look.style(item, name)), state).toEqual(['solid', '2px', 'calc(-1 * 2px)']); expect(look.ratio(look.style(item, 'outline-color'), look.style(item, 'background-color') || 'transparent'), state).toBeGreaterThanOrEqual(3); }
  });
});

it('[look-n7] the arrow of a branch points to the end of the line while it is closed, and down while it is open', () => {
  const look = palettes[0]!, turn = (state: string, dir: string) => look.style(row(`aria-expanded="${state}"`, { branch: true, dir }).querySelector('.hw-icon')!, 'rotate');
  // The artwork points down. A turn against the clock points to the right.
  expect([turn('false', 'ltr'), turn('false', 'rtl'), turn('true', 'ltr'), turn('true', 'rtl')]).toEqual(['calc(-90deg * 1)', 'calc(-90deg * -1)', '0deg', '0deg']);
  const calm = palette('dga', 'light', ['(prefers-reduced-motion: reduce)']); const icon = row('', { branch: true }).querySelector('.hw-icon')!; expect([look.style(icon, 'transition'), calm.style(icon, 'transition')]).toEqual([expect.stringContaining('rotate'), 'none']);
});
it('[look-n7] in forced colours the fill marks the selected row and the outline the focused one', () => {
  const look = palette('dga', 'light', ['(forced-colors: active)']); const read = (state: string) => { const item = row(state, { branch: true }); return ['background-color', 'color', 'outline-style'].map(name => look.style(item, name)).concat(look.style(item.querySelector('.hw-icon')!, 'background-color')); };
  expect(read('aria-selected="true"')).toEqual(['Highlight', 'HighlightText', '', 'HighlightText']); expect(read('aria-selected="true" data-is="focus-visible"')).toEqual(['Highlight', 'HighlightText', 'solid', 'HighlightText']); expect(read('aria-disabled="true"')[1]).toBe('GrayText');
});
