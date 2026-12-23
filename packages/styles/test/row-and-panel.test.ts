import { describe, expect, it } from 'vitest';
import { sheet, sheets } from './cascade';
import { palette } from './look';

describe('selected table rows', () => {
  it('[ROW-01] a selected row is styled by data-selected, also in forced colors, and by no aria-selected', () => {
    for (const file of sheets) expect(sheet(file), file).not.toMatch(/\btr\[aria-selected/u);
    const selected = `tr:is([data-selected=''], [data-selected='true'])`; const tables = sheet('table.css');
    expect(tables).toContain(`.hw-table tbody ${selected}:hover,`); expect(tables.slice(tables.indexOf('forced-colors'))).toContain(`.hw-table tbody ${selected} { outline: 2px solid Highlight;`);
    document.body.innerHTML = '<table><tbody><tr data-selected></tr><tr data-selected="true"></tr><tr data-selected="false"></tr><tr aria-selected="true"></tr></tbody></table>';
    expect([...document.querySelectorAll('tr')].map(row => row.matches(selected))).toEqual([true, true, false, false]); document.body.innerHTML = '';
  });
});

describe('popover and menu panel', () => {
  it('[PANEL-04] the panel is never wider than the viewport, takes the shift of the script and stays where it is without one', () => {
    const panel = /\n\.hw-popover > :is\(\[data-hw-panel\][^{]*\{([^}]*)\}/u.exec(sheet('panel.css'))![1]!;
    expect(panel).toContain('max-inline-size: min(24rem, calc(100vw - 2rem));'); expect(panel).toContain('translate: var(--hw-panel-shift, none);'); expect(sheet('menu.css')).toContain('min-inline-size: min(12rem, calc(100vw - 2rem));');
  });
  it('[MENU-RING-01] the focus ring of an item stands inside its row, so that the next row does not cover it, and is seen on it', () => {
    for (const item of ['<button class="hw-menu-item" id="item" data-is="focus-visible">Edit</button>', '<a href="#" role="menuitem" id="item" data-is="focus-visible">Edit</a>', '<button role="menuitemcheckbox" id="item" data-is="focus-visible hover">Edit</button>']) {
      document.body.innerHTML = `<div class="hw-menu"><div role="menu" class="hw-menu-content">${item}</div></div>`; const row = document.querySelector('#item')!;
      for (const [theme, mode] of [['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const) {
        const look = palette(theme, mode, ['(hover: hover)']), panel = look.style(row.parentElement!, 'background-color'), fill = look.style(row, 'background-color'), offset = look.style(row, 'outline-offset');
        expect(offset, look.name).toMatch(/^calc\(-1 \* /); expect(look.style(row, 'outline-width'), look.name).toBe(/\* (.+)\)$/.exec(offset)![1]); expect(look.ratio(look.style(row, 'outline-color'), fill, panel), look.name).toBeGreaterThanOrEqual(3);
      }
    }
    document.body.innerHTML = '';
  });
});
