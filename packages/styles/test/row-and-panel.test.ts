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
  it('[PANEL-MOTION-01] a popover, a menu and a tooltip fade in and out, and only for a reader who did not ask for less motion', () => {
    const still = palette('dga', 'light', ['(prefers-reduced-motion: reduce)']), moving = palette('dga', 'light', ['(prefers-reduced-motion: no-preference)']);
    for (const panel of ['<div class="hw-popover"><div class="hw-popover-panel" id="panel" HIDDEN></div></div>', '<div class="hw-popover"><div data-hw-panel id="panel" HIDDEN></div></div>', '<div class="hw-menu"><div role="menu" class="hw-menu-content" id="panel" HIDDEN></div></div>', '<span class="hw-tooltip" role="tooltip" id="panel" HIDDEN></span>']) {
      const look = (hidden: boolean) => { document.body.innerHTML = panel.replace('HIDDEN', hidden ? 'hidden' : ''); return document.querySelector('#panel')!; };
      // One transition for both ways, so that what opens again on its way out turns back. It replaces the animation of the others.
      for (const hidden of [false, true]) {
        const move = moving.style(look(hidden), 'transition').replaceAll(/ cubic-bezier\([^)]*\)/g, ''); for (const property of ['opacity 120ms', 'display 120ms allow-discrete', 'overlay 120ms allow-discrete']) expect(move, panel).toContain(property);
        expect(moving.style(look(hidden), 'animation'), panel).toBe('none');
      }
      // On its way out it takes no press, and what lies behind it does.
      expect([moving.style(look(true), 'opacity'), moving.style(look(true), 'pointer-events')], panel).toEqual(['0', 'none']);
      for (const hidden of [false, true]) expect(['animation', 'transition'].map(property => still.style(look(hidden), property)), panel).toEqual(['', '']);
    }
    document.body.innerHTML = '';
    for (const [file, name] of [['panel.css', 'panel'], ['tooltip.css', 'tooltip']] as const) {
      const [before, modern] = sheet(file).split('@supports (overlay: auto)'); expect(before, file).toContain(`animation: hw-${name}-in var(--hw-duration-fast)`); expect(modern, file).toMatch(/@starting-style \{ opacity: 0; \}/);
    }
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
