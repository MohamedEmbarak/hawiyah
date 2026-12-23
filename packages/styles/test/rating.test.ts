// The look of a rating and of a score in every state: which stars are full, their colours, the ring, the sizes and the word for
// the value. tests/host/rating.spec.ts measures what the browsers draw of it.
import { afterEach, describe, expect, it } from 'vitest';
import { palette } from './look';

const palettes = [palette('dga', 'light'), palette('dga', 'dark'), palette('hawiyah', 'light'), palette('hawiyah', 'dark')];
const forced = palette('dga', 'light', ['(forced-colors: active)']);
const all = (selector: string) => [...document.querySelectorAll(selector)];
const radio = (checked: boolean) => `<input type="radio"${checked ? ' checked' : ''}><span aria-hidden="true"></span>`;
/** Five stars. `state` is what the pointer does with the star `at`, as look.ts reads it. */
const whole = (chosen: number, more = '', state = '', at = 0) => { document.body.innerHTML = `<fieldset class="hw-field hw-rating" ${more}>${[1, 2, 3, 4, 5].map(star => `<label${star === at ? ` data-is="${state}"` : ''}>${radio(star === chosen)}</label>`).join('')}<span class="hw-rating-text"></span></fieldset>`; return all('label > span'); };
/** The same as ten halves: the value of each is its number divided by two. A pointer over a half is over its star too. */
const halves = (chosen: number, more = '', state = '', at = 0) => { document.body.innerHTML = `<fieldset class="hw-field hw-rating" ${more}>${[1, 2, 3, 4, 5].map(star => `<span class="hw-rating-item"${Math.ceil(at / 2) === star ? ` data-is="${state}"` : ''}>${[star * 2 - 1, star * 2].map(half => `<label data-half="${half % 2 ? 'start' : 'end'}"${half === at ? ` data-is="${state}"` : ''}>${radio(half === chosen)}</label>`).join('')}</span>`).join('')}</fieldset>`; return all('label > span'); };
const score = (more = '') => { document.body.innerHTML = `<div class="hw-rating-display" ${more}><span class="hw-rating-stars"><span class="hw-rating-star"><span class="hw-rating-fill"></span></span></span><span class="hw-rating-score">3.5/5</span></div>`; return all('.hw-rating-star, .hw-rating-fill, .hw-rating-score') as [Element, Element, Element]; };
const readOnly = 'data-hw-readonly="true"', parts = ['::before', '::after'] as const;
afterEach(() => { document.body.innerHTML = ''; });

describe.each(palettes.map(look => [look.name, look] as const))('%s', (_, look) => {
  const color = (name: string) => look.token(`color-${name}`), paint = (star: Element) => parts.map(part => look.style(star, 'background-color', part)), stars = (list: Element[]) => list.map(paint);
  const full = [color('rating-fill'), color('rating-fill')], empty = [color('rating-empty'), color('rating-outline')], pressed = [color('rating-pressed'), color('rating-pressed')];
  const row = (length: number, count: number, first: string[], rest = empty) => Array.from({ length }, (_, index) => index < count ? first : rest);

  it('[rating-chosen] the chosen star and those before it are full, a half one half, and no star stands on a tile', () => {
    for (const chosen of [0, 3, 5]) expect(stars(whole(chosen)), `${chosen} stars`).toEqual(row(5, chosen, full));
    for (const chosen of [1, 7, 8, 10]) expect(stars(halves(chosen)), `${chosen} halves`).toEqual(row(10, chosen, full));
    for (const state of ['', 'hover', 'hover active']) { whole(3, '', state, 2); for (const cell of all('label')) expect(look.style(cell, 'background-color'), state).toBe('transparent'); }
  });
  it('[rating-hover] the stars up to the pointer are full, also over a higher answer, and a fixed rating does not follow it', () => {
    for (const [chosen, at] of [[4, 2], [2, 4], [0, 1]]) expect(stars(whole(chosen!, '', 'hover', at)), `${at} over ${chosen}`).toEqual(row(5, at!, full));
    for (const [chosen, at] of [[7, 3], [3, 8]]) expect(stars(halves(chosen!, '', 'hover', at)), `half ${at} over ${chosen}`).toEqual(row(10, at!, full));
    expect(stars(whole(3, readOnly, 'hover', 5))).toEqual(row(5, 3, full)); expect(stars(halves(3, readOnly, 'hover active', 9))).toEqual(row(10, 3, full));
    const rest = stars(whole(3, 'disabled')); expect(stars(whole(3, 'disabled', 'hover active', 5))).toEqual(rest);
  });
  it('[rating-pressed] a pressed star wins over the one under the pointer, with and without one', () => {
    for (const state of ['hover active', 'active']) { expect(stars(whole(4, '', state, 2)), state).toEqual(row(5, 2, pressed)); expect(stars(halves(9, '', state, 5)), state).toEqual(row(10, 5, pressed)); }
    // The pointer has left the star that it still holds down.
    const list = whole(4, '', 'active', 2); list[4]!.parentElement!.dataset.is = 'hover'; expect(stars(list)).toEqual(row(5, 2, pressed));
    for (const surface of ['surface', 'canvas']) expect(look.ratio(pressed[0]!, 'transparent', color(surface)), surface).toBeGreaterThanOrEqual(3);
  });
  it('[rating-fixed] a read-only rating keeps its colours on the fill of a read-only field, and an unavailable one is grey', () => {
    expect(stars(whole(3, readOnly))).toEqual(row(5, 3, full)); for (const cell of all('label')) expect(look.style(cell, 'background-color')).toBe(color('surface-hover'));
    halves(3, readOnly); for (const item of all('.hw-rating-item')) expect(look.style(item, 'background-color')).toBe(color('surface-hover'));
    for (const edge of [full[1]!, empty[1]!]) expect(look.ratio(edge, color('surface-hover'))).toBeGreaterThanOrEqual(3);
    const grey = row(5, 3, [color('on-disabled'), color('on-disabled')], ['transparent', color('border')]);
    for (const more of ['disabled', `disabled ${readOnly}`, 'disabled aria-invalid="true"', 'disabled data-variant="brand"']) { expect(stars(whole(3, more)), more).toEqual(grey); expect(look.style(all('label')[0]!, 'background-color'), more).toBe('transparent'); expect(look.style(all('.hw-rating-text')[0]!, 'color'), more).toBe(color('on-disabled')); }
    // Also when each radio is unavailable and not the group.
    whole(3); document.body.innerHTML = document.body.innerHTML.replaceAll('<input ', '<input disabled '); expect(stars(all('label > span'))).toEqual(grey);
  });
  it('[rating-error] the edge of every star says that the answer is wrong', () => {
    expect(stars(whole(3, 'aria-invalid="true"')).map(([, edge]) => edge)).toEqual(Array.from({ length: 5 }, () => color('danger'))); expect(look.ratio(color('danger'))).toBeGreaterThanOrEqual(3);
  });
  it('[rating-ring] the ring of the focus lies inside the cell of its star', () => {
    const list = whole(3); all('input')[2]!.setAttribute('data-is', 'focus-visible focus');
    const ring = (star: Element) => ['outline-style', 'outline-width', 'outline-offset', 'outline-color'].map(property => look.style(star, property));
    expect(ring(list[2]!)).toEqual(['solid', '2px', 'calc(-1 * 2px)', color('focus-contrast')]); expect(ring(list[1]!)[0]).toBe('');
  });
  it('[rating-variant] both types are seen, and brand has the colour of the brand in a rating and in a score', () => {
    const brand = [color('primary-text'), color('primary-text')]; expect(stars(whole(3, 'data-variant="brand"'))).toEqual(row(5, 3, brand)); expect(stars(whole(4, 'data-variant="brand"', 'active', 2))).toEqual(row(5, 2, pressed));
    for (const [variant, [ink]] of [['default', full], ['brand', brand]] as const) {
      const [star, fill] = score(`data-variant="${variant}"`); expect(look.style(fill, 'background-color', '::before'), variant).toBe(ink); expect(paint(star), variant).toEqual(empty);
      for (const surface of ['surface', 'canvas', 'card']) expect(look.ratio(ink!, 'transparent', color(surface)), `${variant} on ${surface}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('sizes, motion and forced colours', () => {
  it('[rating-size] one variable drives the star, its cell and its fill, in a rating and in a score', () => {
    for (const [more, size, text] of [['', '30px', '1rem'], ['data-size="md"', '30px', '1rem'], ['data-size="sm"', '1.25rem', '0.875rem'], ['data-size="lg"', '2.5rem', '1.125rem']] as const) {
      const look = palettes[0]!, drawn = (element: Element, part: string) => /\/ (\S+) no-repeat$/.exec(look.style(element, 'mask', part))![1];
      const [star] = whole(3, more), [cell] = all('label'), word = all('.hw-rating-text')[0]!; expect([drawn(star!, '::before'), look.style(cell!, 'inline-size'), look.style(cell!, 'block-size')], more).toEqual([size, `max(2.5rem, ${size} + 0.5rem)`, `max(${look.token('control-height')}, ${size} + 0.5rem)`]); expect(look.style(word, 'font-size'), more).toBe(text);
      halves(3, more); expect(look.style(all('.hw-rating-item > label')[0]!, 'inline-size'), more).toBe(`max(1.5rem, (${size} + 0.5rem) / 2)`);
      const [shape, fill, number] = score(more); expect([look.style(shape, 'inline-size'), look.style(shape, 'block-size'), look.style(fill, 'inline-size', '::before'), drawn(fill, '::before'), look.style(number, 'font-size')], more).toEqual([size, size, size, size, text]);
    }
    // The theme hawiyah has its own size of the present star.
    expect(palettes[2]!.style(score()[0], 'inline-size')).toBe('1.75rem');
  });
  it('[rating-ring] the ring takes its width from the token, in forced colours too', () => {
    for (const media of [[], ['(forced-colors: active)']]) {
      const wide = palette('dga', 'light', media, { '--hw-focus-width': '3px', '--hw-focus-offset': '4px' }), [star] = whole(3); all('input')[0]!.setAttribute('data-is', 'focus-visible');
      expect(['outline-width', 'outline-offset'].map(property => wide.style(star!, property))).toEqual(['3px', 'calc(-1 * 3px)']);
    }
  });
  it('[rating-text] the word has a width and a height that no word changes', () => {
    whole(0); const word = all('.hw-rating-text')[0]!; expect(palettes[0]!.style(word, 'flex')).toBe('1 1 16rem'); expect(palettes[0]!.style(word, 'min-block-size')).toMatch(/^calc\(1em \* [\d.]+\)$/);
    for (const look of palettes) for (const surface of ['surface', 'canvas']) expect(look.ratio(look.style(word, 'color'), 'transparent', look.token(`color-${surface}`))).toBeGreaterThanOrEqual(4.5);
  });
  it('[rating-motion] the colours change in the time of the token, and at once under reduced motion', () => {
    const still = palette('dga', 'light', ['(prefers-reduced-motion: reduce)']);
    for (const [look, wanted] of [[palettes[0]!, `background-color ${palettes[0]!.token('duration-rating')} ease`], [still, 'none']] as const) for (const part of parts) expect(look.style(whole(3)[0]!, 'transition', part)).toBe(wanted);
    expect(still.style(score()[1], 'transition')).toBe('none');
  });
  it('[rating-forced] in forced colours a full star has the colour of a selection, and what cannot be changed has none', () => {
    const paint = (list: Element[]) => list.map(star => parts.map(part => forced.style(star, 'background-color', part))), row = (count: number, ink: string, edge = 'CanvasText') => Array.from({ length: 5 }, (_, index) => index < count ? [ink, ink] : ['Canvas', edge]);
    for (const more of ['', 'data-variant="brand"', 'aria-invalid="true"']) { expect(paint(whole(3, more)), more).toEqual(row(3, 'Highlight')); expect(paint(whole(3, more, 'hover', 2)), more).toEqual(row(2, 'Highlight')); expect(paint(whole(3, more, 'active', 4)), more).toEqual(row(4, 'Highlight')); }
    expect(paint(whole(3, readOnly))).toEqual(row(3, 'CanvasText')); expect(paint(whole(3, 'disabled aria-invalid="true"'))).toEqual(row(3, 'GrayText', 'GrayText')); expect(forced.style(all('.hw-rating-text')[0]!, 'color')).toBe('GrayText');
    const [star] = whole(3); all('input')[0]!.setAttribute('data-is', 'focus-visible'); expect(forced.style(star!, 'outline-color')).toBe('CanvasText'); expect(forced.style(star!, 'forced-color-adjust')).toBe('none'); expect(forced.style(score('data-variant="brand"')[1], 'background-color', '::before')).toBe('Highlight');
  });
});
