import { focusableElements, focusContent } from './control-focus.js';
import type { FocusTarget } from './dialog.js';

export interface RemovalFocusOptions {
  /** Selector, evaluated on the container, of the items one of which is being removed. */
  item: string;
  /** Selector, evaluated on an item, of the control that receives focus. */
  control: string;
  /** Receives focus when no other item has an available control, for example the list root or the heading above it. A
   * function is asked at that moment. An element that is no control needs no tabindex. */
  fallback?: FocusTarget;
}

function available(element: HTMLElement | null | undefined): element is HTMLElement {
  return !!element?.isConnected && !element.matches(':disabled, [disabled], [aria-disabled="true"]') && !element.closest('[hidden], [inert]') && element.checkVisibility?.() !== false;
}

/** Keeps keyboard focus when a control removes its own item. Call at activation, before the item is
 * removed, and call the result after every later render: once the item has gone, focus goes to the same
 * control of the next item, else of the previous one, else to `fallback`. Nothing happens unless focus was
 * on the control, the control is gone or unavailable, and focus was not placed elsewhere in the meantime.
 * The result acts once, and answers whether nothing is left to do. An application may remove the item only after
 * its server has answered, or after a confirmation: while a dialog outside the container holds focus, this waits
 * until the dialog has closed, because the dialog would return focus to the control, which is gone. */
export function prepareRemovalFocus(container: HTMLElement, control: HTMLElement, options: RemovalFocusOptions): () => boolean {
  const idle = () => true;
  try {
    const doc = container.ownerDocument;
    const focused = doc.activeElement;
    if (!focused || !control.contains(focused) || !container.contains(control)) return idle;
    const items = Array.from(container.querySelectorAll<HTMLElement>(options.item));
    // The innermost matching item: querySelectorAll lists an outer item before the ones inside it.
    const item = items.filter(candidate => candidate.contains(control)).pop();
    if (!item) return idle;
    const index = items.indexOf(item);
    const neighbors = [...items.slice(index + 1), ...items.slice(0, index).reverse()];
    let consumed = false;
    const settle = (): boolean => {
      if (consumed) return true;
      try {
        let active = doc.activeElement;
        const dialog = active?.closest<HTMLElement>('dialog, [role="dialog"], [role="alertdialog"]');
        const asking = !!dialog && !dialog.contains(container);
        if (available(control) && container.contains(control)) { consumed = !asking && !control.contains(active); return consumed; }
        if (asking && dialog.localName === 'dialog') {
          // Added once, however many renders come before the dialog closes.
          if ((dialog as HTMLDialogElement).open) { dialog.addEventListener('close', settle, { once: true }); return false; }
          // A closed dialog holds focus until the next frame.
          (active as HTMLElement).blur(); active = doc.activeElement;
        }
        consumed = true;
        if (active && active !== doc.body && active !== doc.documentElement && !item.contains(active)) return true;
        for (const neighbor of neighbors) {
          if (!container.contains(neighbor)) continue;
          const next = neighbor.querySelector<HTMLElement>(options.control);
          if (!available(next)) continue;
          next.focus({ preventScroll: true });
          if (doc.activeElement === next) return true;
        }
        const fallback = typeof options.fallback === 'function' ? options.fallback() : options.fallback;
        if (fallback?.isConnected) focusContent(fallback, { preventScroll: true });
      } catch { /* Focus recovery never breaks the removal itself. */ }
      return true;
    };
    return settle;
  } catch { return idle; }
}

const waiting = new WeakMap<HTMLElement, MutationObserver>();
/** For a message that the application takes away after a press inside it, on its close button or on an action. Call it in the
 * capture phase of that click, before the application hears of it. When the pressed control has gone with the message, at once,
 * after a server has answered or after a question in a dialog, the focus that was on it goes to `target`. Nothing happens while
 * the message stays, or when the reader has moved on. */
export function focusAfterRemoval(message: HTMLElement, press: { readonly target: EventTarget | null }, target: FocusTarget | undefined): void {
  const { ownerDocument: doc } = message, Observer = doc.defaultView?.MutationObserver;
  const control = (press.target as Element | null)?.closest?.<HTMLElement>(focusableElements);
  waiting.get(message)?.disconnect();
  if (!target || !Observer || !control || control === message || !message.contains(control)) return;
  // Safari does not focus a button that is clicked, so the focus is on nothing or on what is around the message.
  if (!doc.activeElement || (doc.activeElement !== control && doc.activeElement.contains(control))) control.focus({ preventScroll: true });
  const settle = prepareRemovalFocus(message, control, { item: focusableElements, control: focusableElements, fallback: target });
  const observer = new Observer(() => { if (settle()) observer.disconnect(); });
  waiting.set(message, observer);
  observer.observe(doc, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'inert', 'style', 'class'] });
}
