import { getView } from './browser-view.js';
import { getToasts, prepareToastDismissFocus } from './toast-focus.js';
import { createToastTimers, type ToastTimersOptions } from './toast-timers.js';

export type ToastRegionHandlers = ToastTimersOptions;
export interface ToastRegionObserver {
  /** Reads the messages that are in the document. Call it after every render. */
  sync(): void;
  /** Call it when a control of a message was pressed, before the application hears of it: when the message goes, now or
   * later, the focus goes on to the next one. */
  prepareFocus(control: Element): void;
  destroy(): void;
}

/** What a region does beside its markup, for the adapters: the time of its messages and the focus when one goes. */
export function observeToastRegion(region: HTMLElement, handlers: ToastRegionHandlers): ToastRegionObserver {
  if (!getView(region)) return { sync() {}, prepareFocus() {}, destroy() {} };
  const timers = createToastTimers(region, handlers);
  let moveFocus: (() => void) | undefined;
  return {
    sync() { moveFocus?.(); timers.sync(getToasts(region)); },
    prepareFocus(control) { const toast = control.closest<HTMLElement>('[data-hw-toast]'); moveFocus = toast ? prepareToastDismissFocus(region, toast) : undefined; },
    destroy() { moveFocus = undefined; timers.destroy(); },
  };
}
