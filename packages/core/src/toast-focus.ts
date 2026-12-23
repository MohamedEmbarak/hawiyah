import { restoreFocus } from './focus.js';

const REGION = '.hw-toast-region, [data-hw="toast-region"]';

/** Whether an element belongs to `region`, and not to a region inside one of its messages. */
function belongsTo(region: HTMLElement, element: Element): boolean {
  const owner = element.closest(REGION);
  return region.contains(element) && (!owner || owner === region || !region.contains(owner));
}
/** The messages of a region that are shown, in their order. */
export function getToasts(region: HTMLElement): HTMLElement[] {
  return [...region.querySelectorAll<HTMLElement>('[data-hw-toast]')].filter(toast => belongsTo(region, toast) && !toast.closest('[hidden]'));
}
export const getToastId = (toast: HTMLElement): string => toast.dataset.hwToast || toast.id;

/** The button that dismisses a message, else its action. */
function focusToast(region: HTMLElement, toast: HTMLElement): boolean {
  return ['[data-hw-dismiss]', '[data-hw-toast-action]'].some(selector => [...toast.querySelectorAll<HTMLElement>(selector)].some(control => belongsTo(region, control) && restoreFocus(control)));
}

/**
 * Keeps the focus when a button inside `toast` was pressed and the application takes the message away: at once, after its
 * server has answered, or after a dialog has asked. Call the result after every render. It acts once, when the message has
 * gone and the focus with it: the focus goes to the next message, else to the one before, else to `previous`, the element
 * that had it before it came into the region, and only when that has gone as well to the region. A focus that somebody has
 * placed elsewhere in the meantime stays.
 */
export function prepareToastDismissFocus(region: HTMLElement, toast: HTMLElement, previous?: HTMLElement | null): () => void {
  const { ownerDocument: document } = region;
  if (!toast.contains(document.activeElement) || !belongsTo(region, toast)) return () => {};
  const toasts = getToasts(region); const index = toasts.indexOf(toast); const neighbors = [...toasts.slice(index + 1), ...toasts.slice(0, index).reverse()];
  const id = getToastId(toast); let done = false;
  const settle = () => {
    if (done || !region.isConnected) return;
    let active = document.activeElement; const dialog = active?.closest<HTMLElement>('dialog, [role="dialog"], [role="alertdialog"]');
    const asking = !!dialog && !dialog.contains(region);
    if (belongsTo(region, toast) && !toast.closest('[hidden]')) { done = !asking && !toast.contains(active); return; }
    if (asking && dialog.localName === 'dialog') {
      // The dialog would give the focus back to the button, which is gone.
      if ((dialog as HTMLDialogElement).open) { dialog.addEventListener('close', settle, { once: true }); return; }
      (active as HTMLElement).blur(); active = document.activeElement;
    }
    done = true;
    if (active && active !== document.body && active !== document.documentElement && !toast.contains(active)) return;
    const shown = getToasts(region);
    // The same message in a new element: the application has kept it.
    if (id && shown.some(other => getToastId(other) === id)) return;
    if ([...new Set([...neighbors.filter(other => shown.includes(other)), ...shown])].some(other => focusToast(region, other))) return;
    if (!restoreFocus(previous)) region.focus({ preventScroll: true });
  };
  return settle;
}
