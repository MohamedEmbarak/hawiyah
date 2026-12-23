import { describe, expect, it } from 'vitest';
import { cascade, sheet, sheets } from './cascade';

describe('selected table rows', () => {
  it('[ROW-01] a selected row is styled by data-selected, also in forced colors, and by no aria-selected', () => {
    for (const file of sheets) expect(sheet(file), file).not.toMatch(/\btr\[aria-selected/u);
    const tables = sheet('table.css'), hover = ['(hover: hover)'], forced = ['(forced-colors: active)'];
    document.body.innerHTML = '<table class="hw-table"><tbody><tr data-selected></tr><tr data-selected="true"></tr><tr data-selected="false"></tr><tr aria-selected="true"></tr></tbody></table>';
    const values = (property: string, media: string[] = []) => [...document.querySelectorAll('tr')].map(row => cascade(tables, row, property, media)), chosen = 'var(--hw-color-primary-subtle-hover)';
    expect(values('background')).toEqual([chosen, chosen, undefined, undefined]); expect(values('outline', forced)).toEqual(['2px solid Highlight', '2px solid Highlight', undefined, undefined]);
    // The pointer does not take the colour of the choice away.
    const moved = new Proxy(document.querySelector('tr')!, { get: (row, name) => name === 'matches' ? (selector: string) => row.matches(selector.replaceAll(':hover', '')) : Reflect.get(row, name, row) });
    expect(cascade(tables, moved, 'background', hover)).toBe(chosen); document.body.innerHTML = '';
  });
});

describe('popover and menu panel', () => {
  it('[PANEL-04] the panel is never wider than the viewport, takes the shift of the script and stays where it is without one', () => {
    const panel = /\n\.hw-popover > :is\(\[data-hw-panel\][^{]*\{([^}]*)\}/u.exec(sheet('panel.css'))![1]!;
    expect(panel).toContain('max-inline-size: min(24rem, calc(100vw - 2rem));'); expect(panel).toContain('translate: var(--hw-panel-shift, none);'); expect(sheet('menu.css')).toContain('min-inline-size: min(12rem, calc(100vw - 2rem));');
  });
});
