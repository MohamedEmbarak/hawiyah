import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

/* The look of the tabs in every palette, computed from the sheets. tests/host/tabs.spec.ts measures the layout in a browser. */

const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const show = (html: string, selector: string) => { document.body.innerHTML = html; const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; };
/** A row of tabs with the attributes of one tab, and one entry of the menu with the hidden tabs. */
const tabs = (tab = '', root = '', bar = '') => `<div class="hw-tabs" ${root}><div class="hw-tab-bar" ${bar}><div class="hw-tab-list" role="tablist"><button class="hw-tab" role="tab" ${tab}>Details</button></div><details class="hw-tabs-overflow"><summary class="hw-tab-overflow-trigger" data-active="true">…</summary><div class="hw-tab-overflow-menu"><button class="hw-tab-overflow-item" aria-pressed="true">Fees</button></div></details></div></div>`;
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`);

  it('[look-n3] the line of the selected tab, of the button of the menu and of a chosen entry stands out from what is under it by 3:1', () => {
    for (const selector of ['.hw-tab', '.hw-tab-overflow-trigger']) {
      const line = look.style(show(tabs('aria-selected="true"'), selector), 'background-color', '::after');
      expect(line, selector).toBe(color('primary-text'));
      for (const under of ['surface', 'canvas', 'surface-raised']) expect(look.ratio(line, 'transparent', color(under)), `${selector} on ${under}`).toBeGreaterThanOrEqual(3);
    }
    expect(look.style(show(tabs(), '.hw-tab-overflow-item'), 'box-shadow')).toMatch(new RegExp(`${color('primary-text')}$`));
    // In dark mode the primary colour itself measures 3.06:1 on a card and 1.01:1 on the grey rail.
    if (look.name === 'dga dark') expect(look.ratio(look.style(show(tabs('aria-selected="true"'), '.hw-tab'), 'background-color', '::after'))).toBeCloseTo(6.43, 1);
  });

  it('[look-n15] the selected pill has a fill that can be seen, with text that can be read on it', () => {
    const pill = (state = '') => show(tabs(`aria-selected="true" ${state}`, 'data-variant="pills"'), '.hw-tab'), fill = look.style(pill(), 'background-color');
    expect(fill).toBe(color('primary-subtle-hover')); expect(look.ratio(look.style(pill(), 'color'), fill)).toBeGreaterThanOrEqual(4.5); expect(look.style(pill('data-is="focus"'), 'outline-width')).toBe('2px');
    // The colour of before measured 1.05:1 on a white card and 1.10:1 on a dark one.
    for (const under of ['surface', 'canvas']) { const before = look.ratio(color('primary-subtle'), 'transparent', color(under)); expect(look.ratio(fill, 'transparent', color(under)), under).toBeGreaterThan(before); }
    if (look.name.startsWith('dga')) expect(look.ratio(fill)).toBeGreaterThan(look.name === 'dga light' ? 1.12 : 1.3);
  });

  it('[tabs-disabled-focusable] an unavailable tab and entry of the menu are muted and take no other state, and the tab shows the focus', () => {
    const states = 'aria-disabled="true" data-is="hover active"';
    for (const element of [() => show(tabs(states), '.hw-tab'), () => { const entry = show(tabs(), '.hw-tab-overflow-item'); entry.setAttribute('aria-pressed', 'false'); entry.setAttribute('aria-disabled', 'true'); entry.setAttribute('data-is', 'hover active'); return entry; }]) {
      expect(look.style(element(), 'color')).toBe(color('on-disabled')); expect(['transparent', '']).toContain(look.style(element(), 'background-color')); expect(look.style(element(), 'cursor')).toBe('not-allowed');
    }
    const focused = show(tabs('aria-disabled="true" data-is="focus focus-visible"'), '.hw-tab'); expect(look.style(focused, 'outline-width')).toBe('2px'); expect(look.style(focused, 'outline-color')).toBe(color('focus-contrast')); expect(look.style(focused, 'color')).toBe(color('on-disabled'));
  });

  it('[tabs-text-size] the labels and their line grow with the text of the reader', () => {
    for (const selector of ['.hw-tab', '.hw-tab-overflow-item', '.hw-tab-overflow-trigger']) expect(look.style(show(tabs(), selector), 'font-size'), selector).toMatch(/^[\d.]+rem$/);
    expect(look.style(show(tabs(), '.hw-tab'), 'line-height')).not.toMatch(/px$/);
  });
});

it('[tabs-disabled-focusable][look-n15] forced colours show what is unavailable and what is chosen without a fill', () => {
  const look = palette('dga', 'light', ['(forced-colors: active)']);
  for (const [html, selector] of [[tabs('aria-disabled="true"'), '.hw-tab'], ['<ul class="hw-tree-view" role="tree"><li class="hw-tree-item" role="treeitem" aria-disabled="true">Archive</li></ul>', 'li']] as const) expect(look.style(show(html, selector), 'color'), selector).toBe('GrayText');
  const pill = (state = '') => show(tabs(`aria-selected="true" ${state}`, 'data-variant="pills"'), '.hw-tab'); expect(look.style(pill(), 'outline-color')).toBe('Highlight'); expect(look.style(pill(), 'outline-width')).toBe('1px'); expect(look.style(pill('data-is="focus"'), 'outline-width')).toBe('2px');
  expect(look.style(show(tabs(), '.hw-tab-overflow-item'), 'outline-width')).toBe('1px'); const entry = show(tabs(), '.hw-tab-overflow-item'); entry.setAttribute('data-is', 'focus-visible'); expect(look.style(entry, 'outline-width')).toBe('2px');
});
