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
});
