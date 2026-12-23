import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, expect, it } from 'vitest';

const source = readFileSync(resolve(import.meta.dirname, '../src/filter-panel.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** The stylesheet as it applies at one viewport width. jsdom evaluates no media query. */
function at(rem: number): string {
  return source.replace(/@media \((max|min)-width: ([\d.]+)rem\) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g, (_, side: string, limit: string, rules: string) => (side === 'max' ? rem <= Number(limit) : rem >= Number(limit)) ? rules : '').replace(/@media \(forced-colors: active\) \{(?:[^{}]*\{[^{}]*\})*\s*\}/g, '');
}
function shown(rem: number, open?: boolean) {
  document.body.innerHTML = `<style>${at(rem)}</style><form class="hw-filter-panel"${open === undefined ? '' : ` data-open="${open}"`}><button class="hw-button hw-filter-panel-toggle">Filter</button><div class="hw-filter-panel-content"><input></div></form>`;
  const visible = (selector: string) => getComputedStyle(document.querySelector(selector)!).display !== 'none';
  return { toggle: visible('.hw-filter-panel-toggle'), content: visible('.hw-filter-panel-content') };
}
afterEach(() => document.body.replaceChildren());

it('[fp-css] shows the toggle and follows data-open below 48rem', () => {
  for (const width of [20, 47.9]) { expect(shown(width, false)).toEqual({ toggle: true, content: false }); expect(shown(width, true)).toEqual({ toggle: true, content: true }); }
});
it('[fp-css-wide] shows the content and no toggle from 48rem, whatever data-open is', () => {
  for (const width of [48, 80]) for (const open of [false, true]) expect(shown(width, open)).toEqual({ toggle: false, content: true });
});
it('[fp-css-script] shows the content of authored markup that no script has enhanced', () => { expect(shown(20)).toEqual({ toggle: false, content: true }); });
it('[fp-css-rows] keeps the height of its rows beside a taller column', () => {
  document.body.innerHTML = `<style>${at(20)}</style><form class="hw-filter-panel"></form>`; expect(getComputedStyle(document.querySelector('form')!).getPropertyValue('align-content')).toBe('start');
});
it('[fp-css-groups] divides groups that follow each other by their line alone, with the same space above and below a closed one', () => {
  const group = '<details class="hw-filter-group"><summary class="hw-filter-group-summary">Status</summary></details>';
  // The Angular host is the element beside the other groups.
  for (const [first, second] of [[group, group], [`<hw-filter-group>${group}</hw-filter-group>`, `<hw-filter-group>${group}</hw-filter-group>`]]) {
    document.body.innerHTML = `<style>${at(20)}</style><form class="hw-filter-panel" data-open="true"><div class="hw-filter-panel-content">${first}${second}</div></form>`;
    const [start, next] = [...document.querySelector('.hw-filter-panel-content')!.children], style = (element: Element, property: string) => getComputedStyle(element).getPropertyValue(property), details = [...document.querySelectorAll('details')];
    expect([start!, next!].map(element => style(element, 'margin-block-start'))).toEqual(['', 'calc(-1 * var(--hw-space-4))']); expect(details.map(element => style(element, 'padding-block-start') || style(element, 'padding-block'))).toEqual(['0', 'var(--hw-space-1)']);
  }
});
it('[fp-css-title] sets the title of a group a step above the labels of the fields in it', () => {
  document.body.innerHTML = `<style>${at(20)}</style><details class="hw-filter-group"><summary class="hw-filter-group-summary">Status</summary></details>`; const style = getComputedStyle(document.querySelector('summary')!);
  expect([style.fontSize, style.fontWeight]).toEqual(['var(--hw-text-lg)', 'var(--hw-weight-semibold)']);
});
it('[fp-css-button] keeps the width of a button among the controls, such as a reset or the button that shows more of them', () => {
  for (const place of ['hw-filter-panel-content', 'hw-filter-group-content']) {
    document.body.innerHTML = `<style>${at(20)}</style><form class="hw-filter-panel" data-open="true"><div class="${place}"><input><button class="hw-button"></button></div></form>`;
    expect(['button', 'input'].map(name => getComputedStyle(document.querySelector(name)!).getPropertyValue('justify-self')), place).toEqual(['start', '']);
  }
});
it('[fp-css-chip] never narrows the remove button of a long chip', () => {
  document.body.innerHTML = `<style>${at(20)}</style><div class="hw-applied-filters"><ul><li><span class="hw-chip">Long<button></button></span></li></ul></div>`; expect(getComputedStyle(document.querySelector('button')!).getPropertyValue('flex-shrink') || getComputedStyle(document.querySelector('button')!).getPropertyValue('flex')).toMatch(/^(?:0|none)$/);
});
it('[fp-css-logical] uses logical properties and no raw colour', () => {
  expect(source).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|min-width|max-width|min-height|max-height)\s*:/); expect(source).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});
