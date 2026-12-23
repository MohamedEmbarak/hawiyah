import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, expect, it } from 'vitest';

const source = readFileSync(resolve(import.meta.dirname, '../src/components/results-view.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const message = '<div class="hw-empty"><h3>No requests</h3></div>';
const show = (status: string, text = '', region = status === 'empty' ? message : '') => {
  document.body.innerHTML = `<style>${source.replace(/@media \(forced-colors: active\) \{[^{}]*\{[^{}]*\}\s*\}/g, '')}</style><section class="hw-results" data-status="${status}"><div class="hw-results-header"><p class="hw-results-status" role="status">${text}</p><div class="hw-results-controls"><!-- --></div></div>${region}<div class="hw-results-content"></div><div class="hw-results-pagination"><!-- --></div></section>`;
  return (selector: string) => getComputedStyle(document.querySelector(selector)!);
};
afterEach(() => document.body.replaceChildren());

it('[rv-css] keeps the status element rendered in every status, and out of sight while it is empty or the empty message repeats it', () => {
  for (const [status, text] of [['ready', '24 requests'], ['loading', 'Loading'], ['error', ''], ['empty', 'No requests']] as const) { const style = show(status, text)('.hw-results-status'); expect(style.display).not.toBe('none'); expect(style.visibility).not.toBe('hidden'); expect(style.position === 'absolute', status).toBe(status === 'empty' || status === 'error'); }
});
it('[rv-css-empty] leaves the text of the status in view while nothing shows in the place of the empty message', () => {
  for (const region of ['', '<div hwresultsempty=""><!-- --></div>', '<div class="hw-alert" hidden></div>', '<div class="hw-results-more" hidden><button>Load more</button></div>']) expect(show('empty', 'No requests', region)('.hw-results-status').position, region).not.toBe('absolute');
  expect(show('empty', 'No requests', '<my-message>Nothing here</my-message>')('.hw-results-status').position).toBe('absolute');
});
it('[rv-css-header] sets the header on one baseline, and asks the same space for the status whatever its text is', () => {
  const style = show('ready', '24 requests'); expect(style('.hw-results-header').getPropertyValue('align-items')).toBe('baseline'); expect(style('.hw-results-status').getPropertyValue('flex')).toBe('1 1 10rem');
});
it('[rv-css-rows] keeps the height of its rows beside a taller column', () => { expect(show('ready')('.hw-results').getPropertyValue('align-content')).toBe('start'); });
it('[rv-css-regions] hides the controls and the pagination while they hold nothing', () => {
  const style = show('ready'); expect(style('.hw-results-controls').display).toBe('none'); expect(style('.hw-results-pagination').display).toBe('none'); expect(style('.hw-results-content').display).not.toBe('none');
});
it('[rv-css-focus] draws the ring of the heading with the tokens of the library', () => { expect(source).toContain('outline: var(--hw-focus-width) solid'); expect(source).toContain('outline-offset: var(--hw-focus-offset)'); });
it('[rv-css-logical] uses logical properties and no raw colour', () => {
  expect(source).not.toMatch(/(?:^|[;\s{])(?:(?:margin|padding|border)-(?:left|right|top|bottom)|left|right|top|bottom|width|height|min-width|max-width|min-height|max-height)\s*:/); expect(source).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});
