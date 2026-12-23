import { getView } from './browser-view.js';
import { createCleanup } from './cleanup.js';
import { createFrameTask } from './frame-task.js';
import { observeOpenModal } from './page-lock.js';
import { getToasts, prepareToastDismissFocus } from './toast-focus.js';
import { createToastTimers, isBehindModal, type ToastTimersOptions } from './toast-timers.js';
import { createToastVisits } from './toast-visits.js';

export interface ToastRegionHandlers<Message> extends ToastTimersOptions {
  /** From now on the region shows these messages, and no other: a modal dialog is in front, where nobody hears or reads a new
   * one. `null` ends it. Without this handler nothing is held back. */
  onHold?: ((messages: readonly Message[] | null) => void) | undefined;
  /** The keys that lead to the messages and back, in the format of `aria-keyshortcuts`. Without them no key is listened to. */
  getShortcut?(): string | null | undefined;
}
export interface ToastRegionObserver<Message> {
  /** Reads the messages that are in the document. Call it after every render, with those that the application gives. */
  sync(messages?: readonly Message[]): void;
  /** Call it when a control of a message was pressed, before the application hears of it: when the message goes, now or
   * later, the focus goes on to the next one, and after the last one back to where it was before it came to the messages. */
  prepareFocus(control: Element): void;
  destroy(): void;
}

/**
 * What a region does beside its markup, for the adapters: the time of its messages, the focus when one goes, the keys that
 * lead to it and back, and the messages that arrive while a modal dialog is in front. Those wait until one frame after the
 * last dialog has closed. The focus has returned by then, so a screen reader says them after the element that has it.
 */
export function observeToastRegion<Message extends { readonly id: string }>(region: HTMLElement, handlers: ToastRegionHandlers<Message>): ToastRegionObserver<Message> {
  const view = getView(region); if (!view) return { sync() {}, prepareFocus() {}, destroy() {} };
  const { ownerDocument: document } = region; const { onHold } = handlers; const scope = createCleanup();
  const timers = createToastTimers(region, handlers); scope.add(timers.destroy);
  const visits = createToastVisits(region, () => handlers.getShortcut?.()); scope.add(visits.destroy);
  let moveFocus: (() => void) | undefined;

  /** What the last render has shown, in copies, because an application can change a message in place. */
  let shown: readonly Message[] = [];
  let held: readonly Message[] | null = null;
  const hold = (messages: readonly Message[] | null) => { held = messages; onHold!(messages); };
  const release = createFrameTask(view, () => { if (held && !isBehindModal(region)) { gone.disconnect(); hold(null); } });
  const check = () => {
    if (!isBehindModal(region)) { if (held) release.request(); return; }
    release.cancel(); if (held) return;
    gone.observe(document, { childList: true, subtree: true }); hold(shown);
  };
  // An application can take an open dialog out of the page without closing it, and nothing reports that.
  const gone = new view.MutationObserver(check);
  if (onHold) {
    scope.add(observeOpenModal(document, check));
    scope.add(() => { release.cancel(); gone.disconnect(); if (held) hold(null); });
  }

  return {
    sync(messages = []) {
      if (scope.destroyed) return;
      if (onHold) {
        const given = new Set(messages.map(({ id }) => id));
        // A dialog that the application opens with its own code does not say so: the first message after that finds it.
        if (!held) { const last = shown.filter(({ id }) => given.has(id)); if (isBehindModal(region)) { shown = last; check(); } else shown = messages.map(message => ({ ...message })); }
        else { const left = held.filter(({ id }) => given.has(id)); if (left.length < held.length) hold(left); check(); }
      }
      moveFocus?.(); visits.sync(); timers.sync(getToasts(region));
    },
    prepareFocus(control) { const toast = control.closest<HTMLElement>('[data-hw-toast]'); moveFocus = toast ? prepareToastDismissFocus(region, toast, visits.previous) : undefined; },
    destroy() { moveFocus = undefined; scope.destroy(); },
  };
}
