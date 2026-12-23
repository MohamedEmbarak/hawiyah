import { getView } from './browser-view.js';
import { createCleanup } from './cleanup.js';
import { focusedBeside } from './dialog.js';
import { getOpenModal, observeOpenModal } from './page-lock.js';
import { warnInDevelopment } from './text.js';
import { getToastId } from './toast-focus.js';
import type { ToastMessage } from './toast-message.js';
import { hasTabStop } from './visible-area.js';

/** Everybody needs time to find and read a message (WCAG 2.2.1). */
const SHORTEST = 5000;
/** A timer of the browser that has to wait longer ends at once. */
const LONGEST = 2 ** 31 - 1;

/** For how many milliseconds a message is shown: its own `duration`, else that of the region. `null` when it stays until
 * somebody takes it away, as every message does that the reader must not miss. */
export function getToastDuration(message: Partial<ToastMessage<unknown>>, region?: number | null): number | null {
  const duration = message.duration === undefined ? region : message.duration;
  if (typeof duration !== 'number' || !(duration <= LONGEST)) return null;
  if (message.urgent || message.tone === 'danger' || message.dismissible === false || message.action || message.loading) return null;
  if (duration >= SHORTEST) return duration;
  warnInDevelopment('ToastRegion\u0000duration', `Hawiyah: ToastRegion shows a message for ${SHORTEST} milliseconds or longer, so the "duration" ${duration} counts as ${SHORTEST}. A message with the duration null stays until it is dismissed.`);
  return SHORTEST;
}

/** Whether a modal dialog is in front of the region, so that nobody can read or reach its messages. */
export function isBehindModal(region: HTMLElement): boolean {
  const modal = getOpenModal(region.ownerDocument);
  return !!modal && !modal.contains(region);
}

export interface ToastTimersOptions {
  /** For how many milliseconds the message is shown, or null when it stays. */
  getDuration(id: string, toast: HTMLElement): number | null;
  /** The time of a message is over. It is reported once. */
  onExpire(id: string, toast: HTMLElement): void;
}
export interface ToastTimers {
  /** Tells which messages are shown. Call it after every render. */
  sync(toasts: readonly HTMLElement[]): void;
  destroy(): void;
}
interface ToastTime { readonly duration: number | null; readonly words: string; timer?: number | undefined; over: boolean }

/**
 * Counts the time of the messages of a region. The time of a message starts when it is shown. All of them stop while the
 * pointer is over the region or the focus in it, while the page is hidden, while the window is not the one in use, and while
 * a modal dialog is in front. After that the whole time starts again, and so it does when the words of a message change. A
 * message with something to press in its text stays.
 */
export function createToastTimers(region: HTMLElement, { getDuration, onExpire }: ToastTimersOptions): ToastTimers {
  const view = getView(region); if (!view) return { sync() {}, destroy() {} };
  const { ownerDocument: document } = region; const scope = createCleanup();
  // By element, because a message in authored markup may have no id.
  const shown = new Map<HTMLElement, ToastTime>();
  let hovered = false; let away = false;
  const isStopped = () => hovered || away || document.visibilityState === 'hidden' || region.contains(focusedBeside(region)) || isBehindModal(region);
  const stop = (message: ToastTime) => { view.clearTimeout(message.timer); message.timer = undefined; };
  const start = (toast: HTMLElement, message: ToastTime) => {
    if (message.duration === null || message.over || message.timer !== undefined) return;
    message.timer = view.setTimeout(() => {
      message.timer = undefined;
      // A dialog that the application opens with its own code does not say so.
      if (isStopped()) { update(); return; }
      message.over = true; onExpire(getToastId(toast), toast);
    }, message.duration);
  };
  const update = () => { const stopped = isStopped(); for (const [toast, message] of shown) if (stopped) stop(message); else start(toast, message); };
  for (const [type, over] of [['pointerenter', true], ['pointerleave', false]] as const) scope.listen(region, type, () => { hovered = over; update(); });
  for (const type of ['focusin', 'focusout']) scope.listen(region, type, update);
  for (const [type, left] of [['blur', true], ['focus', false]] as const) scope.listen(view, type, () => { away = left; update(); });
  scope.listen(document, 'visibilitychange', update);
  scope.add(observeOpenModal(document, update));
  scope.add(() => { for (const message of shown.values()) stop(message); shown.clear(); });
  return {
    sync(toasts) {
      if (scope.destroyed) return;
      for (const [toast, message] of shown) if (!toasts.includes(toast)) { stop(message); shown.delete(toast); }
      // A region without a message has no size, and the pointer does not say that it has left.
      if (!toasts.length) hovered = false;
      for (const toast of toasts) {
        const content = toast.querySelector<HTMLElement>('.hw-toast-content'); const words = (content ?? toast).textContent ?? '';
        const duration = content && hasTabStop(content) ? null : getDuration(getToastId(toast), toast); const known = shown.get(toast);
        if (known && known.duration === duration && known.words === words) continue;
        if (known) stop(known);
        shown.set(toast, { duration, words, over: false });
      }
      update();
    },
    destroy: scope.destroy,
  };
}
