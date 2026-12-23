import { describe, expect, it } from 'vitest';
import { sheet, sheets } from './cascade';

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
});
