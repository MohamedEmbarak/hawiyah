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
it('[fp-css-logical] uses logical properties and no raw colour', () => {
  expect(source).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|min-width|max-width|min-height|max-height)\s*:/); expect(source).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});
