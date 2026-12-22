// A press with the pointer in its two halves, as a browser sends it: focus moves when it starts, the click follows when
// it ends. The tests of the four adapters use it for a field that waits for the end of a press.

/** Focus has moved when this returns: to `target`, or away from the field when `target` takes no focus. */
export function press(target: HTMLElement): void {
  target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, buttons: 1 }));
  if (target.tabIndex >= 0) target.focus(); else (document.activeElement as HTMLElement).blur();
}
/** Another window takes the focus: `target` hears that it lost it and stays the active element of its page. Let
 * `document.hasFocus()` answer false meanwhile. */
export function leaveWindow(target: HTMLElement): void {
  target.dispatchEvent(new FocusEvent('blur')); target.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
}
/** `labelled` is the input whose label is pressed: a browser gives it the focus with the click, jsdom does not.
 * Resolves after the task in which the field answers. */
export function release(target: HTMLElement, labelled?: HTMLElement): Promise<void> {
  target.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); target.click(); labelled?.focus();
  return new Promise(resolve => { setTimeout(resolve, 0); });
}
