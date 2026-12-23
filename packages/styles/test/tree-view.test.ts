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
/** One row with `content` before its label, in a tree with the attributes `tree`. */
const rowWith = (state: string, content: string, { tree = '', label = 'Files', className = 'hw-tree-item' } = {}) => {
  document.body.innerHTML = `<ul class="hw-tree-view" role="tree" ${tree}><li class="${className}" role="treeitem" ${state}>${content}<span class="hw-tree-label">${label}</span></li></ul>`;
  return document.querySelector('li')!;
};
const mark = '<span class="hw-tree-checkbox" aria-hidden="true"></span>';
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

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`), fillOf = (element: Element) => look.style(element, 'background-color') || 'transparent', read = (element: Element, names: string[], pseudo = '') => names.map(name => look.style(element, name, pseudo));

  it('[tree-multiple-selection] the box of a row is drawn like a Checkbox in every state', () => {
    for (const [checked, disabled] of [['false', false], ['true', false], ['mixed', false], ['false', true], ['true', true], ['mixed', true]] as const) {
      const box = rowWith(`aria-checked="${checked}"${disabled ? ' aria-disabled="true"' : ''}`, mark).querySelector('.hw-tree-checkbox')!, input = Object.assign(document.createElement('input'), { type: 'checkbox', className: 'hw-checkbox', checked: checked === 'true', indeterminate: checked === 'mixed', disabled }); document.body.append(input);
      const parts = ['inline-size', 'block-size', 'border-width', 'border-style', 'border-color', 'border-radius', 'background-color', 'color']; expect(read(box, parts), `${checked} ${disabled}`).toEqual(read(input, parts));
      const drawn = ['mask', 'mask-image', 'inline-size', 'block-size', 'background-color']; if (checked === 'false') expect(read(box, ['content'], '::before')).toEqual(['']); else expect(read(box, drawn, '::before'), `${checked} ${disabled}`).toEqual(read(input, drawn, '::before'));
    }
  });
  it('[tree-multiple-selection] the edge and the mark of the box are seen on every fill of the row', () => {
    for (const state of ['', 'data-is="hover"', 'data-is="hover active"']) {
      const row = rowWith(`aria-checked="false" ${state}`, mark), box = row.querySelector('.hw-tree-checkbox')!; expect(look.ratio(look.style(box, 'border-color'), fillOf(row)), state).toBeGreaterThanOrEqual(3); expect(look.ratio(look.style(box, 'border-color'), fillOf(box)), state).toBeGreaterThanOrEqual(3);
    }
    for (const state of ['', 'data-is="hover active"']) { const box = rowWith(`aria-checked="true" ${state}`, mark).querySelector('.hw-tree-checkbox')!; expect(look.ratio(look.style(box, 'color'), fillOf(box)), state).toBeGreaterThanOrEqual(3); expect(look.style(box, 'border-color')).toBe(fillOf(box)); }
  });
  it('[tree-multiple-selection] in an unavailable tree every row and its box are unavailable, whoever has written the state', () => {
    const own = rowWith('aria-checked="true" aria-disabled="true"', mark), looks = [read(own, ['color', 'cursor', 'background-color']), read(own.firstElementChild!, ['border-color', 'background-color', 'color'])];
    const row = rowWith('aria-checked="true" data-is="hover active"', mark, { tree: 'aria-disabled="true"' }); expect([read(row, ['color', 'cursor', 'background-color']), read(row.firstElementChild!, ['border-color', 'background-color', 'color'])]).toEqual(looks);
  });
  it('[tree-async-children] the row that loads and the row of an error can be read, take no fill, and their text starts where a child starts', () => {
    const status = { className: 'hw-tree-item hw-tree-status' }, retry = { ...status, label: 'Not loaded. <span class="hw-tree-retry">Try again</span>' };
    const loading = rowWith('aria-disabled="true" data-is="hover"', '<span class="hw-spinner" aria-hidden="true"></span>', status); expect(read(loading, ['color', 'cursor', 'background-color'])).toEqual([color('text-muted'), 'default', '']); expect(look.ratio(look.style(loading, 'color'), 'transparent')).toBeGreaterThanOrEqual(4.5);
    // The spinner takes 20px of the 28px of a toggle, and the space beside it stays.
    const [before, after] = look.style(loading.firstElementChild!, 'margin-inline').split(/(?<=\)) (?=calc)/).map(pixels); expect([before! + 28 + 8, before! + 20 + after!]).toEqual([4, -8]);
    const error = rowWith('data-is="hover active"', '', retry), again = error.querySelector('.hw-tree-retry')!; expect(read(error, ['color', 'cursor', 'background-color'])).toEqual([color('danger'), 'default', '']); expect(read(again, ['text-decoration', 'cursor'])).toEqual(['underline', 'pointer']);
    for (const text of [error, again, rowWith('', '', retry).querySelector('.hw-tree-retry')!]) expect(look.ratio(look.style(text, 'color'), 'transparent')).toBeGreaterThanOrEqual(4.5);
    const off = rowWith('aria-disabled="true" data-is="hover"', '', retry); expect(read(off.querySelector('.hw-tree-retry')!, ['color', 'text-decoration', 'cursor'])).toEqual([color('text-muted'), 'none', 'default']);
  });
  it('[tree-empty-message] the text of an empty tree has the height of a row and can be read', () => {
    document.body.innerHTML = '<ul class="hw-tree-view"><li class="hw-tree-empty">Nothing</li></ul>'; const empty = document.querySelector('li')!; expect([pixels(look.style(empty, 'min-block-size')), look.style(empty, 'box-sizing'), look.style(empty, 'font-size')]).toEqual([40, 'border-box', look.token('text-sm')]);
    expect(look.style(empty, 'color')).toBe(color('text-muted')); expect(look.ratio(look.style(empty, 'color'), 'transparent')).toBeGreaterThanOrEqual(4.5);
  });
});

it('[tree-multiple-selection] in forced colours a checked box has the colours of a selection, and a mixed one its own mark', () => {
  const look = palette('dga', 'light', ['(forced-colors: active)']), read = (state: string) => { const box = rowWith(state, mark).firstElementChild!; return ['forced-color-adjust', 'border-color', 'background-color', 'color'].map(name => look.style(box, name)); };
  expect([read('aria-checked="false"'), read('aria-checked="true"'), read('aria-checked="mixed"'), read('aria-checked="true" aria-disabled="true"')]).toEqual([['none', 'ButtonText', 'Canvas', 'HighlightText'], ['none', 'Highlight', 'Highlight', 'HighlightText'], ['none', 'Highlight', 'Highlight', 'HighlightText'], ['none', 'GrayText', 'Canvas', 'GrayText']]);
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
