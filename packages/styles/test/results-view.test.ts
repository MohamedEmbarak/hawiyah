import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { palette } from './look';

const source = readFileSync(resolve(import.meta.dirname, '../src/components/results-view.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const show = (status: string, text = '') => {
  document.body.innerHTML = `<style>${source.replace(/@media \(forced-colors: active\) \{[^{}]*\{[^{}]*\}\s*\}/g, '')}</style><section class="hw-results" data-status="${status}"><div class="hw-results-header"><p class="hw-results-status" role="status">${text}</p><div class="hw-results-controls"><!-- --></div></div><div class="hw-results-content"></div><div class="hw-results-pagination"><!-- --></div></section>`;
  return (selector: string) => getComputedStyle(document.querySelector(selector)!);
};
afterEach(() => document.body.replaceChildren());

it('[rv-css] keeps the status element rendered in every status, and out of sight while it is empty or the empty message repeats it', () => {
  for (const [status, text] of [['ready', '24 requests'], ['loading', 'Loading'], ['error', ''], ['empty', 'No requests']] as const) { const style = show(status, text)('.hw-results-status'); expect(style.display).not.toBe('none'); expect(style.visibility).not.toBe('hidden'); expect(style.position === 'absolute', status).toBe(status === 'empty' || status === 'error'); }
});
it('[rv-css-header] sets the header on one baseline, and asks the same space for the status whatever its text is', () => {
  const style = show('ready', '24 requests'); expect(style('.hw-results-header').getPropertyValue('align-items')).toBe('baseline'); expect(style('.hw-results-status').getPropertyValue('flex')).toBe('1 1 10rem');
});
it('[rv-css-rows] keeps the height of its rows beside a taller column', () => { expect(show('ready')('.hw-results').getPropertyValue('align-content')).toBe('start'); });
it('[rv-css-regions] hides the controls and the pagination while they hold nothing', () => {
  const style = show('ready'); expect(style('.hw-results-controls').display).toBe('none'); expect(style('.hw-results-pagination').display).toBe('none'); expect(style('.hw-results-content').display).not.toBe('none');
});
it('[rv-css-logical] uses logical properties and no raw colour', () => {
  expect(source).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|min-width|max-width|min-height|max-height)\s*:/); expect(source).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});
it('[rv-css-pages] gives the number of a page the whole height of its button', () => {
  document.body.innerHTML = '<nav class="hw-pagination"><button class="hw-button hw-pagination-item" data-variant="ghost">1</button><button class="hw-button hw-pagination-arrow" data-variant="ghost" data-hw-next></button></nav>';
  for (const theme of ['dga', 'hawiyah'] as const) for (const button of document.querySelectorAll('button')) expect(palette(theme, 'light').style(button, 'padding-block'), theme).toBe('0');
});
