import { getView } from './browser-view.js';
import { createCleanup } from './cleanup.js';
import { isDisabled } from './focus.js';
import { bindSwipeDismiss } from './swipe.js';

const canDismiss = (toast: HTMLElement) => [...toast.querySelectorAll('[data-hw-dismiss]')].some(button => !isDisabled(button) && !button.closest('[hidden], [inert]'));

/**
 * Lets a finger or a pen push a message of `region` over the edge of the window that the stylesheet names for it. That works
 * where the message has a button to dismiss it, and `dismiss` does what this button does. A message that the application
 * keeps comes back to its place. The returned function ends it.
 */
export function bindToastSwipe(region: HTMLElement, dismiss: (toast: HTMLElement) => void): () => void {
  if (!getView(region)) return () => {};
  const scope = createCleanup(); let held: HTMLElement | undefined; let letGo: (() => void) | undefined;
  // Messages come and go, so one gets its listeners when it is pressed, before the press reaches it.
  scope.listen(region, 'pointerdown', ({ target }) => {
    const toast = (target as Element).closest<HTMLElement>('[data-hw-toast]'); const owner = toast?.closest('.hw-toast-region, [data-hw="toast-region"]');
    if (!toast || toast === held || (owner && owner !== region && region.contains(owner))) return;
    letGo?.(); held = toast;
    letGo = bindSwipeDismiss(toast, { canStart: () => canDismiss(toast), onDismiss: () => { dismiss(toast); return true; } });
  }, true);
  scope.add(() => letGo?.());
  return scope.destroy;
}
