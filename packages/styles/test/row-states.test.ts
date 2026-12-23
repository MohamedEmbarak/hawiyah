import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

/* The rows of a list that is walked through answer to the pointer in the same two colours: tabs, triggers of an accordion
   and of a collapsible part, rows of a tree, links of the page navigation and page numbers. */

/** The smallest distance of two fills that is seen, see look.ts. */
const seen = 3.9;
const blue = { '--hw-color-primary': '#1d4ed8', '--hw-color-primary-text': '#1e40af' };
const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark'), palette('custom', 'light', [], blue)];
/** Each row with the attributes of its state, and the element that holds its text. */
const rows: [name: string, html: (state: string) => string, row: string, text?: string][] = [
  ['tab', state => `<div class="hw-tabs"><div class="hw-tab-list" role="tablist"><button class="hw-tab" role="tab" aria-selected="false" ${state}>Files</button></div></div>`, '.hw-tab'],
  ['selected tab', state => `<div class="hw-tabs"><div class="hw-tab-list" role="tablist"><button class="hw-tab" role="tab" aria-selected="true" ${state}>Files</button></div></div>`, '.hw-tab'],
  ['tab in the menu', state => `<div class="hw-tabs"><div class="hw-tab-overflow-menu"><button class="hw-tab-overflow-item" ${state}>Files</button></div></div>`, '.hw-tab-overflow-item'],
  ['accordion trigger', state => `<div class="hw-accordion"><details class="hw-accordion-item"><summary class="hw-accordion-trigger" ${state}>Files</summary></details></div>`, 'summary'],
  ['open accordion trigger', state => `<div class="hw-accordion"><details class="hw-accordion-item" open data-hw-expanded="true"><summary class="hw-accordion-trigger" ${state}>Files</summary></details></div>`, 'summary'],
  ['collapsible trigger', state => `<div class="hw-collapsible"><button class="hw-collapsible-trigger" ${state}>Files</button></div>`, 'button'],
  ['collapsible summary', state => `<details class="hw-collapsible"><summary ${state}>Files</summary></details>`, 'summary'],
  ['tree row', state => `<ul class="hw-tree-view" role="tree"><li class="hw-tree-item" role="treeitem" aria-selected="false" ${state}>Files</li></ul>`, 'li'],
  ['link of the page navigation', state => `<nav class="hw-content-nav"><ul class="hw-content-nav-list"><li><a class="hw-content-nav-link" ${state}><span class="hw-content-nav-label">Files</span></a></li></ul></nav>`, 'a', '.hw-content-nav-label'],
  ['page', state => `<nav class="hw-pagination"><button class="hw-button hw-pagination-item" data-variant="ghost" ${state}>2</button></nav>`, 'button'],
  ['page as a link', state => `<nav class="hw-pagination"><a class="hw-button hw-pagination-item" data-variant="ghost" ${state}>2</a></nav>`, 'a'],
  ['current page', state => `<nav class="hw-pagination"><button class="hw-button hw-pagination-item" data-variant="ghost" aria-current="page" ${state}>2</button></nav>`, 'button'],
  ['arrow of the pages', state => `<nav class="hw-pagination"><button class="hw-button hw-pagination-arrow" data-variant="ghost" ${state}></button></nav>`, 'button'],
  ['hidden pages', state => `<nav class="hw-pagination"><details class="hw-pagination-gap"><summary class="hw-pagination-gap-trigger" ${state}>…</summary></details></nav>`, 'summary'],
];
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`);
  const read = (html: string, row: string, text = row) => { document.body.innerHTML = html; const [box, label] = [document.querySelector(row)!, document.querySelector(text)!]; return { fill: look.style(box, 'background-color'), text: look.style(label, 'color'), ring: look.style(box, 'outline-style') }; };

  it.each(rows)('[row-states] a %s shows the pointer and the press, also while it has the focus, and its text stays readable', (name, html, row, text) => {
    const rest = read(html(''), row, text), hover = read(html('data-is="hover"'), row, text), pressed = read(html('data-is="hover active"'), row, text), pressedInFocus = read(html('data-is="hover active focus focus-visible"'), row, text);
    expect([hover.fill, pressed.fill, pressedInFocus.fill], name).toEqual([color('surface-hover'), color('action-outline-active'), color('action-outline-active')]); expect(rest.fill).not.toBe(hover.fill);
    expect([pressed.text, pressedInFocus.text], name).toEqual([color('text'), color('text')]); expect(pressedInFocus.ring).toBe('solid');
    for (const state of [hover, pressed]) expect(look.ratio(state.text, state.fill), name).toBeGreaterThanOrEqual(4.5);
    // The two fills can be told from the card under them, and from each other.
    expect(look.distance(hover.fill), name).toBeGreaterThanOrEqual(seen); expect(look.distance(pressed.fill, hover.fill), name).toBeGreaterThanOrEqual(seen);
  });

  it.each(rows)('[row-states] an unavailable %s does not answer to the pointer', (name, html, row, text) => {
    const rest = read(html('aria-disabled="true"'), row, text); for (const state of ['hover', 'hover active']) expect(read(html(`aria-disabled="true" data-is="${state}"`), row, text), `${name} ${state}`).toEqual(rest);
  });

  it('[row-states] a selected row of a tree keeps its fill, and the button beside a page number keeps its own', () => {
    const selected = (state: string) => read(`<ul class="hw-tree-view" role="tree"><li class="hw-tree-item" role="treeitem" aria-selected="true" ${state}>Files</li></ul>`, 'li').fill; expect([selected('data-is="hover"'), selected('data-is="hover active"')]).toEqual([selected(''), selected('')]);
    const go = (state: string) => read(`<nav class="hw-pagination"><div class="hw-pagination-jump"><button class="hw-button" ${state}>Go</button></div></nav>`, 'button');
    expect([go('').fill, go('data-is="hover"').fill]).toEqual([color('primary'), color('primary-hover')]); for (const state of ['', 'data-is="hover"', 'data-is="hover active"']) expect(look.ratio(go(state).text, go(state).fill), state).toBeGreaterThanOrEqual(4.5);
  });
});

it('[row-states] with reduced motion no row fades between its fills', () => {
  const calm = palette('dga', 'light', ['(prefers-reduced-motion: reduce)']), moving = palette('dga', 'light');
  for (const [name, html, row] of rows) { document.body.innerHTML = html(''); expect(moving.style(document.querySelector(row)!, 'transition'), name).toMatch(/background-color/); document.body.innerHTML = html(''); expect(calm.style(document.querySelector(row)!, 'transition'), name).toBe('none'); }
});
