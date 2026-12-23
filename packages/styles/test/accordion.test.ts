import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const show = (html: string, selector: string) => { document.body.innerHTML = html; return document.querySelector(selector)!; };
const item = (state = '') => `<div class="hw-accordion"><details class="hw-accordion-item" data-hw-expanded="false"><summary class="hw-accordion-trigger" ${state}>Fees</summary><div class="hw-accordion-content">None</div></details></div>`;
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  it('[acc-disabled] an unavailable title has the disabled colour in its words and its chevron, answers to no pointer and keeps its focus ring', () => {
    const read = (state: string) => { const title = show(item(state), 'summary'); return [look.style(title, 'color'), look.style(title, 'color', '::after'), look.style(title, 'background-color'), look.style(title, 'cursor')]; };
    const rest = [look.token('color-on-disabled'), look.token('color-on-disabled'), 'transparent', 'not-allowed'];
    for (const pointer of ['', 'hover', 'hover active', 'focus', 'hover active focus focus-visible']) expect(read(`aria-disabled="true" data-is="${pointer}"`), pointer).toEqual(rest);
    expect(read('data-is="hover"')).not.toEqual(rest);
    expect(look.style(show(item('aria-disabled="true" data-is="focus focus-visible"'), 'summary'), 'outline-style')).toBe('solid');
  });
});
it('[acc-disabled] forced colours grey the words and the chevron of an unavailable title', () => {
  const look = palette('dga', 'light', ['(forced-colors: active)']), title = show(item('aria-disabled="true"'), 'summary');
  expect([look.style(title, 'color'), look.style(title, 'color', '::after')]).toEqual(['GrayText', 'GrayText']);
});
