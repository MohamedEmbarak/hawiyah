import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const part = (root = '', summary = '') => { document.body.innerHTML = `<details class="hw-collapsible" ${root}><summary class="hw-collapsible-trigger" ${summary}>Requirements</summary><div class="hw-collapsible-content">None</div></details>`; return document.querySelector('summary')!; };
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  it('[collapsible-motion] the row is no wider than its box, 48px high, with its ring inside, and answers to the pointer', () => {
    const read = (state: string, ...properties: string[]) => { const row = part('', `data-is="${state}"`); return properties.map(property => look.style(row, property)); };
    expect(read('', 'box-sizing', 'inline-size', 'min-block-size', 'background-color')).toEqual(['border-box', '100%', '3rem', 'transparent']);
    expect(read('focus focus-visible', 'outline-style', 'outline-width', 'outline-offset', 'outline-color')).toEqual(['solid', '2px', '-4px', look.token('color-focus-contrast')]);
    for (const [state, fill] of [['hover', 'surface-hover'], ['hover active', 'action-outline-active'], ['hover active focus focus-visible', 'action-outline-active']] as const) expect(read(state, 'background-color', 'color'), state).toEqual([look.token(`color-${fill}`), look.token('color-text')]);
  });

  it('[collapsible-motion] the chevron turns while the part is open, back as soon as it closes, and is grey with its label when the part is unavailable', () => {
    const turned = (root: string) => look.style(part(root), 'rotate', '::after');
    expect([turned(''), turned('open'), turned('open data-hw-expanded="true"'), turned('open data-hw-expanded="false"')]).toEqual(['', '180deg', '180deg', '']);
    for (const state of ['', 'hover', 'hover active']) { const row = part('', `aria-disabled="true" data-is="${state}"`); expect([look.style(row, 'color'), look.style(row, 'color', '::after'), look.style(row, 'background-color'), look.style(row, 'cursor')], state).toEqual([look.token('color-on-disabled'), look.token('color-on-disabled'), 'transparent', 'not-allowed']); }
  });
});
it('[collapsible-motion] reduced motion stops the chevron and the fill of the row; forced colours keep both signs', () => {
  const calm = palette('dga', 'light', ['(prefers-reduced-motion: reduce)']), forced = palette('dga', 'light', ['(forced-colors: active)']);
  const row = part(); expect([calm.style(row, 'transition'), calm.style(row, 'transition', '::after')]).toEqual(['none', 'none']);
  expect(forced.style(part(), 'color', '::after')).toBe('ButtonText'); const off = part('', 'aria-disabled="true"'); expect([forced.style(off, 'color'), forced.style(off, 'color', '::after')]).toEqual(['GrayText', 'GrayText']);
});
