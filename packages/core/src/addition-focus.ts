import { getView } from './browser-view.js';
import { focusedBeside } from './dialog.js';
import { prepareRemovalFocus } from './removal-focus.js';
import type { RemovalFocusOptions } from './removal-focus.js';
import { focusClickedTrigger } from './trigger-focus.js';
import { getTabStops } from './visible-area.js';

export interface AdditionFocusOptions extends RemovalFocusOptions {
  /** The element inside the container to which the application adds. */
  content: HTMLElement;
  /** Whether the page may scroll to the new control: after a press of a key. After a click the view stays where it is. */
  scroll: boolean;
}
/** The press that a container still waits for. */
const waiting = new WeakMap<HTMLElement, () => void>();

/**
 * Moves the focus on after a button such as "Load more". What it adds stands before the button, so a reader who stayed on
 * the button would have to go back for it. Call it in the click handler, before the application is told. It waits while the
 * button has `aria-busy="true"`; once something new is there, the first new control takes the focus. A batch without a
 * control leaves the focus on the button. When the button has gone with the last batch, `prepareRemovalFocus` finds the
 * place, with the same options. Nothing happens when the reader has gone on to something else in the meantime.
 *
 * It watches the container itself, so it does not matter in which order the application adds the batch, ends the loading and
 * takes the button away. A second press in the same container replaces the first; the returned function ends it.
 */
export function prepareAdditionFocus(container: HTMLElement, button: HTMLElement, { content, scroll, ...removal }: AdditionFocusOptions): () => void {
  waiting.get(container)?.();
  const view = getView(container); if (!view) return () => {};
  focusClickedTrigger(button);
  const { document } = view;
  const known = new Set(content.querySelectorAll('*'));
  const stops = getTabStops(content);
  const settle = prepareRemovalFocus(container, button, removal);

  const findAdded = () => {
    const now = getTabStops(content);
    // An application that draws everything anew has the old results first.
    if (stops.length && !stops.some(stop => content.contains(stop))) return now[stops.length];
    let added: HTMLElement | undefined;
    // From the end, because what stands below the list, such as a link in the foot of a table, was there before.
    for (const stop of now.reverse()) { if (!known.has(stop)) added = stop; else if (added) break; }
    return added;
  };
  const check = () => {
    const gone = !container.contains(button) || button.closest('[hidden], [inert]') !== null;
    const { activeElement, body, documentElement } = document;
    const lost = !activeElement || activeElement === body || activeElement === documentElement;
    if (focusedBeside(button) !== button && !(gone && lost)) { stop(); return; }
    // A button that was taken away while it was busy says so for ever.
    if (!gone && button.getAttribute('aria-busy') === 'true') return;
    const added = findAdded(); if (!added && !gone) return;
    stop();
    if (added) added.focus({ preventScroll: !scroll }); else settle();
  };
  const observer = new view.MutationObserver(check);
  const stop = () => { observer.disconnect(); waiting.delete(container); };
  observer.observe(container, { attributes: true, attributeFilter: ['aria-busy', 'hidden', 'inert'], childList: true, subtree: true });
  waiting.set(container, stop);
  return stop;
}
