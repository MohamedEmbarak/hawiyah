import { getView } from './browser-view.js';
import { createCleanup } from './cleanup.js';
import { restoreFocus } from './focus.js';
import { getToasts } from './toast-focus.js';
import { isShortcut } from './toast-shortcut.js';
import { isBehindModal } from './toast-timers.js';

export interface ToastVisits {
  /** Where the focus was before it came to the messages, by the key, with Tab or with a press. */
  readonly previous: HTMLElement | null;
  /** Call it after every render. */
  sync(): void;
  destroy(): void;
}

/**
 * The way to the messages and back. `getShortcut` returns the keys, in the format of `aria-keyshortcuts`; without them no key
 * is listened to. They move the focus to the region while it shows a message and no modal dialog is in front. The same keys,
 * and Escape, return it to where it was. Escape takes no message away: its button is one Tab further.
 */
export function createToastVisits(region: HTMLElement, getShortcut: () => string | null | undefined): ToastVisits {
  if (!getView(region)) return { previous: null, sync() {}, destroy() {} };
  const { ownerDocument: document } = region; const scope = createCleanup();
  let previous: HTMLElement | null = null;
  /** The part of the region that had the focus last. */
  let last: Element | null = null;
  const isInside = (node: EventTarget | null) => region.contains(node as Node | null);
  /** The element that has lost or gets the focus. The page itself is no place to go back to. */
  const getOther = (event: Event) => { const { relatedTarget } = event as FocusEvent; return relatedTarget === document.body ? null : relatedTarget as HTMLElement | null; };
  const end = () => { previous = last = null; };

  scope.listen(region, 'focusin', event => {
    const { target } = event; const from = getOther(event);
    if (from) { if (!isInside(from)) previous = from; }
    // From nowhere. A message that has gone and a window that is used again look the same, but are no new visit.
    else if (last?.isConnected && last !== target) previous = null;
    last = target as Element;
  });
  scope.listen(region, 'focusout', event => { const to = getOther(event); if (to && !isInside(to)) end(); });

  const onKey = (event: Event) => {
    const key = event as KeyboardEvent; const chosen = isShortcut(key, getShortcut() ?? '');
    if (isInside(document.activeElement)) { if ((chosen || key.key === 'Escape' && !key.defaultPrevented && !key.isComposing) && restoreFocus(previous)) key.preventDefault(); }
    else if (chosen && getToasts(region).length && !isBehindModal(region)) { region.focus(); key.preventDefault(); }
  };
  let stop: (() => void) | undefined;
  return {
    get previous() { return previous; },
    sync() {
      if (scope.destroyed) return;
      if (getShortcut()) stop ??= scope.listen(document, 'keydown', onKey); else { stop?.(); stop = undefined; }
      const { activeElement: active, body } = document;
      // The reader is at the region itself, and the application has taken the last message away.
      if (active === region) { if (!getToasts(region).length) restoreFocus(previous); } else if (active && active !== body && !isInside(active)) end();
    },
    destroy: scope.destroy,
  };
}
