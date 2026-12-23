// The panels and dialogs that the library has put into the top layer of the browser, where the last one that entered is in front.
import { focusedBeside } from './browser-view.js';

const LAYER = 'dialog, [popover]';

/** Makes an open one ready to enter again and returns what lets it do so, with the element inside it that had the focus, if
 * there was one. One that is closed returns nothing. */
export type Reentry = () => ((focused: HTMLElement | null) => void) | undefined;
/** What the application opens with its own code is not here and is never touched. */
const layers = new WeakMap<Element, Reentry>();

/**
 * Lets `element` enter with `enter`, and what is open inside it again after it, with the focus where it was, as if everything
 * had opened from the outside in. The effects of a component run after those of its children: of two that open at once the
 * outer one comes last, would cover the other, and would give the focus back to it. `reentry` is asked when an element around
 * this one enters later.
 */
export function enterTopLayer(element: Element, enter: () => void, reentry: Reentry): void {
  const focused = focusedBeside(element) as HTMLElement | null; const holder = focused?.closest(LAYER);
  // The innermost one is first, so that the browser gives the focus back step by step.
  const inside = [...element.querySelectorAll(LAYER)].reverse().map(inner => ({ inner, again: layers.get(inner)?.() })).reverse();
  try { enter(); layers.set(element, reentry); } finally { for (const { inner, again } of inside) again?.(inner === holder ? focused : null); }
}
