// What CookieConsent, the question about optional cookies, and CookiePreferences, the choice for each kind, have in common.
// Both show a question, then a message in its place when the application has one, then nothing. The adapter renders it; this
// file says what is shown and lets the focus follow. Nothing here stores a choice.
import { announce } from './announce.js';
import { focusedBeside, type FocusTarget } from './dialog.js';
import { focusContent } from './control-focus.js';
import { restoreFocus, restoreFocusAfterClose } from './focus.js';

/** How far saving a choice about cookies has come. */
export type ConsentStatus = 'idle' | 'loading' | 'success' | 'error';

/** What the reader finds in the region. */
export type ConsentView = 'question' | 'message' | 'closed';

/** `answers`: there is a message for a choice that was saved. `stays`: without one the question stays, as settings on a page do. */
export function getConsentView(open: boolean, status: ConsentStatus, answers: boolean, stays = false): ConsentView {
  if (!open) return 'closed';
  if (status !== 'success') return 'question';
  return answers ? 'message' : stays ? 'question' : 'closed';
}

export interface ConsentFocus {
  /** A button of the region was pressed. Safari does not focus a button that is clicked, so nothing else says there that the
   * reader is in the region; and a dialog that the button opened can close when the button is already hidden. */
  pressed(): void;
  /** Call it after every render. The focus follows a new view: to the message, back to the title of the question, or, when the
   * region closes, to `finalFocus`. It stays where it is for a reader who has moved on; that reader hears the message. */
  follow(view: ConsentView, finalFocus?: FocusTarget): void;
  /** The region leaves the page: the focus that was in it goes to `finalFocus`. So does the focus of a dialog that closes with
   * the region, such as the settings that the question opened: the button to which it would return is gone. */
  leave(finalFocus?: FocusTarget): void;
}

export function createConsentFocus(region: HTMLElement, view: ConsentView): ConsentFocus {
  let shown = view, inRegion = false;
  /** The control that has the focus, or null when the focus is lost on the page, as after its button has gone. */
  const active = (): Element | null => {
    const { activeElement, body, documentElement } = region.ownerDocument, element = focusedBeside(region) ?? activeElement;
    return element === body || element === documentElement ? null : element;
  };
  const leave = (finalFocus?: FocusTarget) => {
    const target = () => typeof finalFocus === 'function' ? finalFocus() : finalFocus, element = active();
    const dialog = element && !region.contains(element) ? element.closest<HTMLElement>('dialog[open]') : null;
    if (element ? region.contains(element) : inRegion) restoreFocus(target());
    dialog?.addEventListener('close', () => { if (shown === 'closed' || !region.isConnected) restoreFocusAfterClose(dialog, target(), null); }, { once: true });
    inRegion = false;
  };
  return {
    pressed() { inRegion = true; },
    leave,
    follow(next, finalFocus) {
      const before = shown; shown = next;
      if (next === before) return;
      if (next === 'closed') { leave(finalFocus); return; }
      inRegion = false;
      if (before === 'closed') return;
      const element = active();
      const text = region.querySelector<HTMLElement>(next === 'message' ? '.hw-cookie-consent-message' : ':scope > :is(h1, h2, h3, h4, h5, h6)');
      if (!element || region.contains(element)) focusContent(text ?? region);
      else if (next === 'message') announce(text?.textContent ?? '');
    },
  };
}

/** A kind of cookie in CookiePreferences. */
export interface CookieCategory {
  id: string;
  label: string;
  /** What these cookies do. */
  description?: string;
  /** The service does not work without them: they are always on, and the reader cannot switch them off. */
  required?: boolean;
}

/** The kinds that are on, in the order of the list: the required ones and those in `selected`. An id without a kind is left out. */
export function getCookieSelection(categories: readonly CookieCategory[], selected: readonly string[]): string[] {
  return categories.filter(({ id, required }) => required || selected.includes(id)).map(({ id }) => id);
}
