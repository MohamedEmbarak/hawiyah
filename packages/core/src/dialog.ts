import { warnInDevelopment } from './text.js';
import { enterTopLayer } from './top-layer.js';

/**
 * A dialog is about to close because the reader pressed Escape, the area beside it or a close button, or swiped it away.
 * `preventDefault()` keeps it open. The question comes before anything changes, and not when the application itself closes
 * the dialog.
 */
export interface CloseRequest {
  readonly reason: 'escape' | 'backdrop' | 'close-button' | 'swipe';
  /** The native event that the request comes from. */
  readonly event: Event;
  readonly defaultPrevented: boolean;
  preventDefault(): void;
}

export function createCloseRequest(reason: CloseRequest['reason'], event: Event): CloseRequest {
  let prevented = false;
  return { reason, event, get defaultPrevented() { return prevented; }, preventDefault() { prevented = true; } };
}

/** Closes `dialog` as the browser does it for Escape: with `cancel`, which a listener can refuse, then with `close`. */
export function cancelDialog(dialog: HTMLDialogElement): void {
  // Omitting a return value preserves the existing returnValue of the dialog.
  if (typeof dialog.requestClose === 'function') { dialog.requestClose(); return; }
  const view = dialog.ownerDocument.defaultView; if (!view) return;
  if (dialog.dispatchEvent(new view.Event('cancel', { cancelable: true })) && dialog.open) dialog.close();
}

/** Where the focus goes when a dialog opens or has closed: an element, or a function that is asked at that moment. */
export type FocusTarget = HTMLElement | null | (() => HTMLElement | null);

/** The element that has the focus in the tree of `node`, which can be a shadow tree. */
export const focusedBeside = (node: Element) => (node.getRootNode() as Document | ShadowRoot).activeElement;

/** The element inside the dialog that names it. */
function titleOf(dialog: HTMLDialogElement): HTMLElement | undefined {
  const ids = dialog.getAttribute('aria-labelledby')?.split(/\s+/) ?? [];
  return [...dialog.querySelectorAll<HTMLElement>('[id]')].find(element => ids.includes(element.id));
}

/** Lets a heading take the focus for once: it is no stop for Tab, and no longer focusable when the focus has moved on. */
function lendFocus(title: HTMLElement): () => void {
  if (title.hasAttribute('tabindex')) return () => {};
  const takeBack = () => { title.removeAttribute('tabindex'); title.removeEventListener('blur', left); };
  // A reader who changes to another window comes back to the title: only then does it stay the active element.
  const left = () => { if (focusedBeside(title) !== title) takeBack(); };
  title.setAttribute('tabindex', '-1'); title.addEventListener('blur', left);
  return takeBack;
}

/** Calls `showModal()` and puts the focus on the target. */
function show(dialog: HTMLDialogElement, target: FocusTarget | 'title' | undefined): void {
  const wanted = target === 'title' ? titleOf(dialog) : typeof target === 'function' ? target() : target;
  if (!wanted || !dialog.contains(wanted)) {
    const problem = wanted ? 'lies outside the dialog' : target === 'title' ? 'is the title, but aria-labelledby names no element inside the dialog' : 'does not exist';
    if (target !== undefined) warnInDevelopment(`openWithFocus\u0000${problem}`, `Hawiyah: the element that takes the focus when a dialog opens ${problem}. The browser chooses one instead.`);
    dialog.showModal(); return;
  }
  const takeBack = target === 'title' ? lendFocus(wanted) : undefined;
  // The browser takes the first element with the attribute, so every other one gives it up for the moment.
  const marked = [dialog, ...dialog.querySelectorAll<HTMLElement>('[autofocus]')].map(element => ({ element, value: element.getAttribute('autofocus') }));
  for (const { element } of marked) element.removeAttribute('autofocus');
  wanted.setAttribute('autofocus', '');
  try { dialog.showModal(); } catch (error) { takeBack?.(); throw error; } finally {
    wanted.removeAttribute('autofocus');
    for (const { element, value } of marked) if (value !== null) element.setAttribute('autofocus', value);
  }
  if (focusedBeside(wanted) !== wanted) wanted.focus();
  if (focusedBeside(wanted) !== wanted) takeBack?.();
}

export const isModal = (dialog: HTMLDialogElement) => { try { return dialog.matches(':modal'); } catch { return false; } };

/** Takes an open dialog out of the top layer for a moment, which only its closing does. For everybody else it stays open, so
 * nobody hears the event that the browser sends for that closing later. */
function closeUnheard(dialog: HTMLDialogElement): void {
  const hold = (event: Event) => { if (event.target !== dialog) return; dialog.removeEventListener('close', hold, true); event.stopImmediatePropagation(); };
  dialog.addEventListener('close', hold, true); dialog.close();
}

/**
 * Opens `dialog` with `showModal()` and puts the focus on `target`, or on the title for `'title'`. During that call the
 * target alone has the attribute `autofocus`, so the browser goes to it directly and a screen reader does not hear the close
 * button first. Without a target the browser decides, and honours an `autofocus` of the content. A target that is missing or
 * outside the dialog leaves the choice to the browser too and warns once in development. The panels and dialogs that are open
 * inside it already are in front of it, and keep the focus. What `showModal()` throws reaches the caller. Nothing happens
 * where the method does not exist.
 */
export function openWithFocus(dialog: HTMLDialogElement, target?: FocusTarget | 'title'): void {
  if (typeof dialog.showModal !== 'function') return;
  const enter = () => show(dialog, target);
  enterTopLayer(dialog, enter, () => {
    if (!isModal(dialog)) return undefined;
    closeUnheard(dialog);
    return focused => {
      // The title has given back what lets it take the focus, so it is asked for like the first time.
      if (!focused || focused === titleOf(dialog)) { enter(); return; }
      const { selectionStart, selectionEnd } = focused as HTMLInputElement; show(dialog, focused);
      // Safari puts the caret at the start of a field that takes the focus this way.
      if (typeof selectionStart === 'number') (focused as HTMLInputElement).setSelectionRange(selectionStart, selectionEnd);
    };
  });
}
