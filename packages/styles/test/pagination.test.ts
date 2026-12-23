import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

/* The look of the pagination in every palette, computed from the sheets. tests/host/pagination.spec.ts measures the layout in a browser. */

const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const show = (html: string, selector: string) => { document.body.innerHTML = html; const found = document.querySelector(selector); if (!found) throw new Error(`no ${selector}`); return found; };
const page = (attributes = '', element = 'button') => `<nav class="hw-pagination"><div class="hw-pagination-items"><${element} class="hw-button hw-pagination-item" data-variant="ghost" data-hw-page="3" ${attributes}>3</${element}></div></nav>`;
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`);

  it('[look-n3] the mark of the current page stands out from what is under it by 3:1', () => {
    const current = show(page('aria-current="page"'), '.hw-pagination-item'), line = look.style(current, 'background-color', '::after');
    expect(line).toBe(color('primary-text'));
    for (const under of ['surface', 'canvas', 'surface-raised']) expect(look.ratio(line, 'transparent', color(under)), under).toBeGreaterThanOrEqual(3);
    // The hawiyah theme draws an edge around the number instead of the line.
    if (look.name.startsWith('hawiyah')) expect(look.style(current, 'border-color')).toBe(color('primary-text')); else expect(look.style(current, 'border-color')).toBe('transparent');
  });

  it('[pagination-links] a page looks the same as a link and as a button, in every state and without an underline', () => {
    const read = (element: 'a' | 'button', attributes: string) => { const found = show(page(attributes, element), '.hw-pagination-item'); return ['color', 'background-color', 'border-color', 'text-decoration', 'outline-width', 'outline-color', 'cursor'].map(property => look.style(found, property)); };
    for (const state of ['', 'data-is="hover"', 'data-is="hover active"', 'data-is="focus focus-visible"', 'aria-current="page"', 'aria-disabled="true"', 'aria-disabled="true" aria-current="page"', 'aria-disabled="true" data-is="hover"']) expect(read('a', state), state).toEqual(read('button', state));
    expect(read('a', '')[3]).toBe('none');
  });

  it('[pagination-links] a link that leads nowhere is quiet, does not answer to the pointer and still shows the focus', () => {
    const off = 'role="link" aria-disabled="true" tabindex="0"', arrow = (attributes: string) => show(`<nav class="hw-pagination"><a class="hw-button hw-pagination-arrow" data-variant="ghost" ${attributes}></a></nav>`, 'a');
    for (const part of [(attributes: string) => show(page(attributes, 'a'), '.hw-pagination-item'), arrow]) {
      for (const state of ['', 'data-is="hover"', 'data-is="hover active"']) expect(['color', 'background-color'].map(property => look.style(part(`${off} ${state}`), property)), state).toEqual([color('on-disabled'), 'transparent']);
      const focused = part(`${off} data-is="focus focus-visible"`); expect([look.style(focused, 'outline-width'), look.style(focused, 'outline-style'), look.style(focused, 'outline-color')]).toEqual([look.token('focus-width'), 'solid', color('focus-contrast')]);
    }
    // "Go" keeps the look of every other button that is off.
    const go = (attributes: string, nav = 'hw-pagination') => { const found = show(`<nav class="${nav}"><div class="hw-pagination-jump"><a class="hw-button" data-variant="secondary" ${attributes}>Go</a></div></nav>`, 'a'); return ['color', 'background-color', 'border-color'].map(property => look.style(found, property)); };
    for (const state of ['', off]) expect(go(state), state).toEqual(go(state, '')); expect(go('').slice(1), 'a fill or a border').not.toEqual(['transparent', 'transparent']);
  });
});

describe('layout', () => {
  const wide = palette('dga', 'light'), narrow = palette('dga', 'light', ['(max-width: 39.999rem)']), phone = palette('dga', 'light', ['(max-width: 39.999rem)', '(max-width: 576px)']);
  const row = (attributes = '') => `<nav class="hw-pagination" ${attributes}><button class="hw-button hw-pagination-arrow" data-hw-previous><span class="hw-pagination-arrow-label">Previous</span></button><span class="hw-pagination-status">Page 2 of 12</span><button class="hw-button hw-pagination-item">2</button><details class="hw-pagination-gap" open><summary class="hw-pagination-gap-trigger">…</summary><div class="hw-pagination-menu"></div></details><span class="hw-pagination-ellipsis" aria-hidden="true">…</span></nav>`;

  it('[pagination-compact] the status or the numbers are taken out of the page, never both and never neither', () => {
    const shown = (look: typeof wide, attributes: string) => ['status', 'item', 'gap', 'ellipsis'].filter(part => look.style(show(row(attributes), `.hw-pagination-${part}`), 'display') !== 'none');
    const numbers = ['item', 'gap', 'ellipsis'];
    for (const [attributes, onWide, onNarrow] of [['', numbers, numbers], ['data-display="responsive"', numbers, ['status']], ['data-display="compact"', ['status'], ['status']]] as const) { expect(shown(wide, attributes), attributes).toEqual(onWide); expect(shown(narrow, attributes), attributes).toEqual(onNarrow); }
    for (const [look, attributes] of [[wide, 'data-display="compact"'], [narrow, 'data-display="responsive"'], [phone, 'data-display="compact"']] as const) { const arrow = show(row(attributes), '.hw-pagination-arrow'); expect([look.style(arrow, 'min-inline-size'), look.style(arrow, 'min-block-size')]).toEqual(['44px', '44px']); }
  });

  it('[pagination-arrow-text] the words are only heard where the numbers need the width', () => {
    const hidden = (look: typeof wide, attributes = '') => look.style(show(row(attributes), '.hw-pagination-arrow-label'), 'clip-path') === 'inset(50%)';
    expect([hidden(wide), hidden(narrow), hidden(narrow, 'data-display="responsive"'), hidden(narrow, 'data-display="compact"')]).toEqual([false, true, false, false]);
    // A reader who makes the text twice as large leaves no room beside the status either: 20rem are then 640 pixels.
    const large = palette('dga', 'light', ['(max-width: 39.999rem)', '(max-width: 19.999rem)']);
    expect([hidden(large, 'data-display="responsive"'), hidden(large, 'data-display="compact"')]).toEqual([true, true]);
    // The arrow keeps its size beside words that wrap.
    expect(wide.style(show(row(), '.hw-pagination-arrow'), 'flex', '::before')).toBe('none');
  });

  it('[look-n17] the menu hangs on its own dots, and on a phone on the whole row', () => {
    const place = (look: typeof wide) => [look.style(show(row(), '.hw-pagination-gap'), 'position'), look.style(show(row(), '.hw-pagination-menu'), 'inset-inline'), look.style(show(row(), '.hw-pagination-menu'), 'max-inline-size')];
    expect(place(wide)).toEqual(['relative', '50% auto', '18.75rem']); expect(place(phone)).toEqual(['static', '0', '100%']);
    // The side that placePanel of core has chosen.
    const block = (side: string) => look.style(show(row().replace('class="hw-pagination-menu"', `class="hw-pagination-menu" data-side="${side}"`), '.hw-pagination-menu'), 'inset-block'), look = wide;
    expect([block('bottom'), block('top')]).toEqual(['calc(100% + 4px) auto', 'auto calc(100% + 4px)']);
  });
});
