import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { bindToastSwipe } from '../src/internal.js';
import { giveSize, swipe, touch } from '../../../tests/helpers/swipe';
import { countListeners } from './fixtures/layout';

const part = (id: string) => document.getElementById(id)!;
const offset = (toast: HTMLElement) => toast.style.getPropertyValue('--hw-swipe-offset');
beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = `<section class="hw-toast-region" id="region"><div>
    <article data-hw-toast="one" id="one"><p>One</p><button data-hw-dismiss>Close</button></article><article data-hw-toast="two" id="two"><p>Two</p><button data-hw-dismiss>Close</button></article>
    <article data-hw-toast="pinned" id="pinned"><p>Pinned</p></article><article data-hw-toast="hidden" id="hidden"><p>Hidden</p><button data-hw-dismiss hidden>Close</button></article><article data-hw-toast="busy" id="busy"><p>Busy</p><button data-hw-dismiss aria-disabled="true">Close</button></article>
    <article id="around"><section class="hw-toast-region"><article data-hw-toast="inner" id="inner"><p>Inner</p><button data-hw-dismiss>Close</button></article></section></article></div></section>`;
  // The stylesheet names the edge on the region. jsdom inherits no custom property.
  for (const toast of document.querySelectorAll<HTMLElement>('[data-hw-toast]')) { toast.style.setProperty('--_hw-swipe-edge', 'end'); giveSize(toast, 200); }
});
afterEach(() => { vi.useRealTimers(); document.body.replaceChildren(); });

it('[TOAST-SWIPE-01] pushes away the message that is pressed, where it has a button for that', () => {
  const dismissed: string[] = [], stop = bindToastSwipe(part('region'), toast => { dismissed.push(toast.id); });
  for (const id of ['two', 'one', 'pinned', 'hidden', 'busy', 'inner']) swipe(part(id).querySelector('p')!, 120, 0);
  expect(dismissed).toEqual(['two', 'one']); swipe(part('one').querySelector('p')!, -120, 0); swipe(part('one').querySelector('p')!, 60, 0); expect(dismissed).toHaveLength(2); stop();
});
it('[TOAST-SWIPE-02] a message that the application keeps comes back, and nothing is left behind', () => {
  const left = countListeners(), dismiss = vi.fn(), stop = bindToastSwipe(part('region'), dismiss), toast = part('one'), text = toast.querySelector('p')!;
  touch(text, 'pointerdown', [100, 100, 0]); touch(text, 'pointermove', [150, 100, 500]); expect(offset(toast)).toBe('50px'); touch(text, 'pointercancel', [150, 100, 600]); expect(offset(toast)).toBe('');
  swipe(text, 120, 0); expect(dismiss).toHaveBeenCalledExactlyOnceWith(toast); expect(offset(toast)).toBe('200px'); vi.advanceTimersByTime(200); expect(offset(toast)).toBe('');
  touch(text, 'pointerdown', [100, 100, 0]); touch(text, 'pointermove', [150, 100, 500]); stop(); expect(offset(toast)).toBe(''); expect(toast.hasAttribute('data-hw-swiping')).toBe(false); expect(left()).toEqual([]); swipe(text, 120, 0); expect(dismiss).toHaveBeenCalledTimes(1);
});
