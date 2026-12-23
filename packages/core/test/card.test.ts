import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '../src/index.js';
import { checkCard, createCardDetails } from '../src/internal.js';

const motions: { target: Element; frames: Keyframe[]; options: KeyframeAnimationOptions; cancelled: boolean; onfinish: (() => void) | null }[] = [];
beforeEach(() => { motions.length = 0; resetTextWarnings(); document.body.innerHTML = '<button></button><div class="region" hidden><a href="#a">Fees</a></div><button id="other"></button>'; });
afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren(); });
const button = () => document.querySelector('button')!, region = () => document.querySelector<HTMLElement>('.region')!;
/** Lets the region move: jsdom has no animations, and the duration comes from the page. */
function motion(duration = '200ms') {
  region().style.setProperty('--hw-duration-accordion', duration); region().style.setProperty('--hw-ease-accordion', 'ease-out');
  region().animate = function (this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) { const entry = { target: this, frames, options, cancelled: false, onfinish: null, cancel() { entry.cancelled = true; } }; motions.push(entry as never); return entry; } as never;
}

describe('createCardDetails', () => {
  it('[card-details-state] the region shows the state at once, closed for the search of the browser, and hidden from it while the card is disabled', () => {
    const details = createCardDetails(button(), region(), () => {});
    details.set(false, false); expect(region().getAttribute('hidden')).toBe('until-found'); details.set(false, true); expect(region().getAttribute('hidden')).toBe('');
    details.set(true, true); expect(region().hasAttribute('hidden')).toBe(false); details.set(true, false); expect(region().hasAttribute('hidden')).toBe(false);
    details.set(false, false); details.destroy(); expect(region().getAttribute('hidden')).toBe('');
  });

  it('[card-details-found] what the search finds is open before it is reported, and stays open', () => {
    const states: boolean[] = [], details = createCardDetails(button(), region(), () => states.push(region().hasAttribute('hidden'))); details.set(false, false);
    region().dispatchEvent(new Event('beforematch')); expect(states).toEqual([false]); details.set(true, false); expect(region().hasAttribute('hidden')).toBe(false);
    details.destroy(); region().dispatchEvent(new Event('beforematch')); expect(states).toHaveLength(1);
  });

  it('[card-details-motion] the height moves with the tokens; a closing region takes no focus, gives it to the button and is hidden at the end', () => {
    motion(); const details = createCardDetails(button(), region(), () => {}); details.set(false, false); expect(motions).toHaveLength(0);
    details.set(true, false); expect(motions).toHaveLength(1); expect(motions[0]!.options).toEqual({ duration: 200, easing: 'ease-out' }); expect(Object.keys(motions[0]!.frames[0]!)).toContain('height'); expect(region().hasAttribute('hidden')).toBe(false); expect(region().style.overflow).toBe('hidden');
    motions[0]!.onfinish!(); expect(region().style.overflow).toBe('');
    region().querySelector('a')!.focus(); details.set(false, false); expect(document.activeElement).toBe(button()); expect([region().hasAttribute('hidden'), region().hasAttribute('inert')]).toEqual([false, true]);
    // Turned around on the way: the first motion ends, the region is usable again.
    details.set(true, false); expect(motions[1]!.cancelled).toBe(true); expect(region().hasAttribute('inert')).toBe(false); expect(motions).toHaveLength(3); motions[2]!.onfinish!();
    details.set(false, false); motions[3]!.onfinish!(); expect([region().getAttribute('hidden'), region().hasAttribute('inert'), region().style.overflow]).toEqual(['until-found', false, '']); details.destroy();
  });

  it('[card-details-still] nothing moves for a reader who asked for less motion, and none without a duration', () => {
    motion(); vi.stubGlobal('matchMedia', () => ({ matches: true })); const details = createCardDetails(button(), region(), () => {}); details.set(false, false); details.set(true, false); expect(motions).toHaveLength(0); expect(region().hasAttribute('hidden')).toBe(false);
    vi.unstubAllGlobals(); motion('0ms'); details.set(false, false); expect(motions).toHaveLength(0); expect(region().getAttribute('hidden')).toBe('until-found'); details.destroy();
  });

  it('[card-details-focus] focus outside the region stays where it is', () => {
    const details = createCardDetails(button(), region(), () => {}); details.set(true, false); const other = document.querySelector<HTMLElement>('#other')!; other.focus(); details.set(false, false); expect(document.activeElement).toBe(other); details.destroy();
  });
});

it('[card-check] reports a card that opens and leads somewhere, and a link without a name, once each', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  for (let time = 0; time < 2; time++) { checkCard('Card', { href: true, named: false, details: true }); checkCard('Card', { href: false, named: false, details: true }); checkCard('Card', { href: true, named: true, details: false }); }
  expect(warn.mock.calls.map(([message]) => String(message).split('.')[0])).toEqual(['Hawiyah: Card has "href" and "details"', 'Hawiyah: Card has "href" but no "title", so its link is read with everything that the card says']);
});
