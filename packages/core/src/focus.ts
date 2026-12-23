import { focusedBeside, lendFocus } from './dialog.js';

export function isDisabled(element: Element): boolean {
  return element.matches(':disabled') || element.getAttribute('aria-disabled') === 'true' || element.hasAttribute('disabled');
}

export function restoreFocus(element: HTMLElement | null | undefined): boolean {
  if (!element?.isConnected || isDisabled(element) || element.closest('[hidden], [inert]')) return false;
  element.focus({ preventScroll: true });
  return element.ownerDocument.activeElement === element;
}

/** Puts the focus on a text, such as a heading or a message, so that a screen reader reads it and Tab goes on from there. The text
 * can take the focus only for as long as it has it, unless it has a `tabindex` of its own. */
export function focusText(element: HTMLElement): boolean {
  const takeBack = lendFocus(element);
  element.focus();
  const focused = focusedBeside(element) === element;
  if (!focused) takeBack();
  return focused;
}

/**
 * Returns focus to `element` once a dialog has closed. The browser itself puts focus back on the element that had it
 * before the dialog opened (`previous`) and reports the closing in a later task. By then the reader, or the
 * application, can have moved on, for example to the field beside the button. Focus that is not on `previous`, not in
 * the dialog and not lost on the page therefore stays where it is.
 */
export function restoreFocusAfterClose(dialog: HTMLElement, element: HTMLElement | null | undefined, previous: Element | null | undefined = element): boolean {
  const { activeElement: active, body, documentElement } = dialog.ownerDocument;
  const unclaimed = !active || active === body || active === documentElement || active === previous || dialog.contains(active);
  return unclaimed && restoreFocus(element);
}
