import { afterEach, describe, expect, it } from 'vitest';
import { sheet } from './cascade';
import { palette } from './look';

/* The arrows, the dots and the slides of the carousel in every palette. */

/** The smallest distance of two fills that is seen, see look.ts. */
const seen = 3.9;
const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark'), palette('custom', 'light', [], { '--hw-color-primary': '#1d4ed8', '--hw-color-primary-hover': '#1e40af', '--hw-color-primary-active': '#1e3a8a', '--hw-color-primary-text': '#1e40af' })];
const show = (html: string, selector: string) => { document.body.innerHTML = `<section class="hw-carousel" data-hw-carousel-ready>${html}</section>`; return document.querySelector(selector)!; };
/** An arrow as the adapters render it, and one of authored markup without a variant. */
const arrows = ['data-variant="secondary" data-size="md"', ''];
const arrow = (state = '', more = arrows[0]!) => show(`<div class="hw-carousel-controls"><div class="hw-carousel-arrows"><button class="hw-button hw-carousel-arrow" data-hw-next ${more} ${state}></button></div></div>`, 'button');
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`);
  const box = (element: Element) => ['background-color', 'color'].map(name => look.style(element, name));

  it('[look-p6] an arrow keeps its colour when the keyboard reaches it, and shows the pointer and a press', () => {
    // The Hawiyah theme gives a focused button the fill of the pointer.
    const focused = color(look.name.startsWith('hawiyah') ? 'primary-hover' : 'primary');
    for (const more of arrows) {
      const states = [['', color('primary')], ['data-is="focus-visible focus"', focused], ['data-is="hover"', color('primary-hover')], ['data-is="hover active"', color('primary-active')], ['data-is="hover active focus-visible focus"', color('primary-active')]] as const;
      for (const [state, fill] of states) { const [shown, glyph] = box(arrow(state, more)); expect([shown, glyph], `${more} ${state}`).toEqual([fill, color('on-primary')]); expect(look.ratio(glyph!, shown), `${more} ${state}`).toBeGreaterThanOrEqual(4.5); expect(look.distance(shown!), state).toBeGreaterThanOrEqual(seen); }
      const ring = arrow('data-is="focus-visible focus"', more); expect(['outline-style', 'outline-width', 'outline-offset', 'outline-color'].map(name => look.style(ring, name)), more).toEqual(['solid', '2px', '2px', color('focus-contrast')]);
    }
  });
  it('[look-p6] an arrow at the end keeps its green under the recorded opacity, and is seen at full strength while it has the focus', () => {
    for (const more of arrows) for (const state of ['disabled', 'aria-disabled="true"', 'aria-disabled="true" data-is="hover active"']) { const end = arrow(state, more); expect([...box(end), look.style(end, 'opacity')], `${more} ${state}`).toEqual([color('primary'), color('on-primary'), '.3']); }
    const focused = arrow('aria-disabled="true" data-is="focus-visible focus"'); expect([...box(focused), look.style(focused, 'opacity'), look.style(focused, 'outline-style')]).toEqual([color('disabled'), color('on-disabled'), '1', 'solid']);
  });
});

describe('the row', () => {
  const look = palettes[0]!;
  const track = (attributes = '') => { document.body.innerHTML = `<section class="hw-carousel" data-hw-carousel-ready ${attributes}><div class="hw-carousel-viewport"><div class="hw-carousel-track"><div class="hw-carousel-slide">1</div><div class="hw-carousel-slide" aria-hidden="true" hidden inert>2</div></div></div></section>`; return ['.hw-carousel-viewport', '.hw-carousel-track', '.hw-carousel-slide:last-child'].map(selector => document.querySelector(selector)!); };
  it('[carousel-swipe] leaves the sideways movement of a finger to the script, unless the application turns it off', () => {
    expect(look.style(track()[0]!, 'touch-action')).toBe('pan-y pinch-zoom'); expect(look.style(track('data-hw-swipe="false"')[0]!, 'touch-action')).not.toContain('pan');
  });
  it('[carousel-swipe] follows the finger without a transition, with the slide beside it in sight', () => {
    const shown = (attributes = '') => { const [, row, beside] = track(attributes); return [look.style(row!, 'transition').split(' ')[0], look.style(beside!, 'visibility')]; };
    expect(shown()).toEqual(['transform', 'hidden']); expect(shown('data-hw-swiping')).toEqual(['none', 'visible']);
  });
  it('[carousel-slides-per-view] never has more slides side by side than the application asks for, and one until the carousel is wide enough', () => {
    const visible = (attributes: string) => look.style(track(attributes)[1]!, '--_hw-carousel-visible');
    expect(['', 'data-hw-slides-per-view="2"', 'data-hw-slides-per-view="3"', 'data-hw-slides-per-view="4"'].map(visible)).toEqual(['min(1, 1)', 'min(1, 2)', 'min(1, 3)', 'min(1, 4)']);
    // The widths, in the order of the sheet. The browser tests measure them.
    const widths = [...sheet('carousel.css').matchAll(/@container hw-carousel \(min-width: ([\d.]+)rem\) \{\s*\.hw-carousel\[data-hw-slides-per-view\] > \.hw-carousel-viewport > \.hw-carousel-track \{ --_hw-carousel-fit: (\d); \}/g)].map(([, width, fit]) => [width, fit]); expect(widths).toEqual([['40', '2'], ['64', '3'], ['80', '4']]);
  });
  it('[carousel-slides-per-view] shows the start of the next slide in the padding at the end of the row', () => {
    const [viewport] = track('data-hw-slides-per-view="2" data-hw-peek'), next = document.querySelector('.hw-carousel-slide:last-child')!; expect(look.style(viewport!, 'padding-inline-end')).toBe('2.5rem'); expect(look.style(next, 'visibility')).toBe('hidden'); expect(look.style(track()[0]!, 'padding-inline-end')).toBe('');
    track('data-hw-slides-per-view="2" data-hw-peek'); const beside = document.querySelector('.hw-carousel-slide:last-child')!; beside.setAttribute('data-hw-peeking', ''); expect(look.style(beside, 'visibility')).toBe('visible');
  });
});
