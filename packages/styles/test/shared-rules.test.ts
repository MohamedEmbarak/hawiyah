import { afterEach, describe, expect, it } from 'vitest';
import { sheet, sheets } from './cascade';
import { palette } from './look';

/* The rules of foundations.css that several components share: the mark on a corner, a coloured surface and the motion of a
   ring that says "busy". tests/host/shared-rules.spec.ts and tests/host/busy-motion.spec.ts look at them in a browser. */

const themes = [['dga', 'light'], ['dga', 'dark'], ['hawiyah', 'light'], ['hawiyah', 'dark']] as const;
const palettes = themes.map(([theme, mode]) => palette(theme, mode));
const show = (html: string, selector: string) => { document.body.innerHTML = html; const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; };
const popups = [
  '<dialog class="hw-dialog" open></dialog>', '<div class="hw-drawer"></div>', '<ul class="hw-listbox"></ul>', '<span class="hw-tooltip"></span>', '<div class="hw-toast"></div>',
  '<div class="hw-popover-panel"></div>', '<div class="hw-menu-content"></div>', '<div class="hw-menu"><div role="menu" id="popup"></div></div>', '<div class="hw-popover"><div data-hw-panel id="popup"></div></div>',
  '<ul class="hw-search-suggestions"></ul>', '<div class="hw-tab-overflow-menu"></div>', '<div class="hw-portal-branch-panel"></div>', '<div class="hw-pagination-menu"></div>',
];
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`);

  it('[mark] a mark is readable in every tone, and the class of a badge changes nothing of it', () => {
    const measures = ['background-color', 'color', 'border-width', 'border-style', 'border-radius', 'padding', 'min-inline-size', 'max-inline-size', 'block-size', 'font-size', 'font-weight', 'line-height', 'white-space', 'display', 'position', 'transform', 'box-shadow'];
    const mark = (tone: string, badge = false) => { const element = show(`<span><span class="hw-indicator-mark${badge ? ' hw-badge' : ''}" ${tone && `data-tone="${tone}"`} ${badge ? 'data-size="sm"' : ''}>3</span></span>`, '.hw-indicator-mark'); return measures.map(property => look.style(element, property)); };
    for (const tone of ['', 'danger', 'primary', 'neutral', 'info', 'success', 'warning']) {
      const [fill, text] = mark(tone);
      expect(look.ratio(text!, fill), tone).toBeGreaterThanOrEqual(4.5);
      // A dot has no text: its colour is all it says.
      expect(look.ratio(fill!), tone).toBeGreaterThanOrEqual(3);
      expect(mark(tone, true), tone).toEqual(mark(tone));
    }
    expect(mark('')).toEqual(mark('danger'));
    expect(new Set(['danger', 'primary', 'neutral', 'info', 'success', 'warning'].map(tone => mark(tone)[0])).size).toBe(6);
  });
  it('[on-color] the text of a coloured surface stays readable on both tints', () => {
    const link = show('<header data-on-color="true"><a id="link">Services</a></header>', '#link');
    const text = look.style(link, '--hw-on-color'), alpha = (name: string) => Number(/^rgb\(0 0 0 \/ (\.\d+)\)$/.exec(look.style(link, name))![1]);
    expect(text).toBe(color('on-primary'));
    const tints = [alpha('--hw-on-color-hover'), alpha('--hw-on-color-pressed')];
    expect(tints[1]).toBeGreaterThan(tints[0]!);
    for (const tint of [0, ...tints]) expect(look.ratio(text, `#000000${Math.round(tint * 255).toString(16).padStart(2, '0')}`, color('primary')), String(tint)).toBeGreaterThanOrEqual(4.5);
  });
  it('[on-color] a light card takes the colours back with "false", what opens above the page by itself', () => {
    const values = (element: Element) => ['--hw-on-color', '--hw-on-color-hover', '--hw-on-color-pressed'].map(name => look.style(element, name));
    const none = ['initial', 'initial', 'initial'];
    expect(values(show('<header data-on-color="true"><div data-on-color="false"><a id="link">Services</a></div></header>', '#link'))).toEqual(none);
    for (const popup of popups) {
      const inside = (attribute = '') => { const element = show(`<header data-on-color="true">${popup}</header>`, '#popup, header > *'); if (attribute) element.setAttribute('data-on-color', attribute); return document.querySelector('#popup') ?? element; };
      expect(values(inside()), popup).toEqual(none);
    }
    // A coloured part of a popup is a coloured surface again.
    expect(values(show('<dialog class="hw-dialog" open><div data-on-color="true"><a id="link">Services</a></div></dialog>', '#link'))[0]).toBe(color('on-primary'));
    expect(values(show('<a id="link">Services</a>', '#link'))).toEqual(['', '', '']);
  });
});

describe('the ring that says "busy"', () => {
  const rings = [['<span class="hw-spinner"></span>', '.hw-spinner', ''], ['<button class="hw-button" aria-busy="true">Send</button>', 'button', '::after'], ['<button class="hw-button" aria-busy="true"><span class="hw-icon"></span>Send</button>', '.hw-icon', '']] as const;
  it.each(themes)('[busy-motion] turns in %s %s with the duration of the theme, and fades without turning under reduced motion', (theme, mode) => {
    const look = palette(theme, mode), still = palette(theme, mode, ['(prefers-reduced-motion: reduce)']);
    for (const [html, selector, pseudo] of rings) {
      expect(look.style(show(html, selector), 'animation', pseudo), html).toBe(`hw-spin ${theme === 'hawiyah' ? '700ms' : '1000ms'} linear infinite`);
      expect(still.style(show(html, selector), 'animation', pseudo), html).toBe('hw-pulse 2s ease-in-out infinite');
    }
    // The shape of a skeleton is what it says: it stands still.
    expect(still.style(show('<span class="hw-skeleton"></span>', '.hw-skeleton'), 'animation')).toBe('none');
  });
  it('[busy-motion] is written once: the other sheets read --hw-animation-busy', () => {
    const named = sheets.filter(name => /\bhw-spin\b(?!\s*\{)/.test(sheet(name).replace(/@keyframes hw-spin\b/g, '')));
    expect(named).toEqual(['foundations.css']);
  });
});
