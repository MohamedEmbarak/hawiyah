// What every modal dialog does, whatever it holds: Dialog and Drawer, the parts, ConfirmDialog, the navigation drawer and the
// calendar of a date picker. The adapter keeps the state and renders it. This file lets the native dialog follow the state,
// asks the application before a way out is used, and knows where the focus goes.
import { getView } from './browser-view.js';
import { createCleanup, type CleanupScope } from './cleanup.js';
import { cancelDialog, createCloseRequest, isModal, openWithFocus, type CloseRequest, type FocusTarget } from './dialog.js';
import { restoreFocusAfterClose } from './focus.js';
import { afterMotion } from './motion-end.js';
import { getOpenModal, lockPageScroll } from './page-lock.js';
import { bindSwipeDismiss, type SwipeEdge } from './swipe.js';
import { hasText, warnInDevelopment } from './text.js';
import { observeScrollableBody, observeVisibleArea } from './visible-area.js';

/** What the component wants at this moment. It is asked for every time it counts, so an adapter hands over its present props. */
export interface ModalSettings {
  /** The name of the component, for the warnings. */
  component: string;
  /** Whether a press beside the dialog closes it, and a finger that pushes it over the edge where it stands. Default true. */
  closeOnBackdrop?: boolean | undefined;
  /** Whether Escape and the Back gesture close it. Default true. */
  closeOnEscape?: boolean | undefined;
  /** Where the focus goes on opening. Without it the browser decides. */
  initialFocus?: FocusTarget | 'title' | undefined;
  /** What the component focuses on opening when neither `initialFocus` nor an `autofocus` in the content says otherwise. */
  defaultFocus?: ((dialog: HTMLDialogElement) => HTMLElement | null) | undefined;
  /** Where the focus goes after closing. Without it, and when it cannot take the focus, to the opener. */
  finalFocus?: FocusTarget | undefined;
  /** Asks the application before a way out is used. */
  onCloseRequest?: ((request: CloseRequest) => void) | undefined;
  /** A way out was used and not refused: the state becomes closed, is reported, and comes back through `sync`. */
  onClose(): void;
  /** The movement of the opening or the closing has ended. */
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
}

export interface Modal {
  /** The control that opens the dialog, where the component knows it. The next opening takes it as the opener, unless the
   * reader has pressed another control by then: the application has not followed the first one. */
  opener: HTMLElement | null | undefined;
  /** Lets the native dialog follow a change of the state. Call it when the state has been rendered: the content has to be there. */
  sync(open: boolean): void;
  /** Call it after a later render: the body of an open dialog can have come, gone or been replaced. */
  refresh(): void;
  /** A way out of the component was used: asks the application, and closes unless it refuses. */
  requestClose(reason: CloseRequest['reason'], event: Event): boolean;
  /** For the `cancel` event of the native dialog. True when the dialog closes: the adapter does it, or leaves it to the browser. */
  cancel(event: Event): boolean;
  /** For the `close` event of the native dialog. True when the browser has closed it and the state does not know yet. */
  closed(event: Event): boolean;
  pointerDown(event: PointerEvent): void;
  pointerCancel(): void;
  click(event: MouseEvent): void;
  /** Closes an open dialog without a report and gives the focus back. */
  destroy(): void;
}

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';
/** The control that was clicked last in a document. Safari does not focus a button that is clicked, so nothing else says there
 * which button has opened a dialog when the application opens it by itself. */
const presses = new WeakMap<Document, { control: HTMLElement | null; count: number; modals: number; stop(): void }>();

function watchPresses(document: Document): () => void {
  let record = presses.get(document);
  if (!record) {
    const next = record = { control: null as HTMLElement | null, count: 0, modals: 0, stop: () => document.removeEventListener('click', note, true) };
    const note = ({ target }: Event) => { next.control = (target as Element).closest?.<HTMLElement>(FOCUSABLE) ?? null; if (next.control) next.count += 1; };
    document.addEventListener('click', note, true); presses.set(document, next);
  }
  const current = record; current.modals += 1;
  return () => { current.modals -= 1; if (!current.modals) { current.stop(); presses.delete(document); } };
}

/** Whether no element has the focus. */
const isNowhere = (element: Element | null, { body, documentElement }: Document) => !element || element === body || element === documentElement;

/** What the browser itself closes with Escape in front of a dialog: a popover of the application and the list of a select. A
 * selector that a browser does not know matches nothing there. */
const PLATFORM_PANELS = ['[popover]:not([popover="manual" i]):popover-open', 'select:open'];
const hasPlatformPanel = (document: Document) => PLATFORM_PANELS.some(selector => { try { return document.querySelector(selector) !== null; } catch { return false; } });

/** Whether something says what the dialog is, so that a screen reader has a name to say when it opens. */
function hasName(dialog: HTMLDialogElement): boolean {
  if (hasText(dialog.getAttribute('aria-label'))) return true;
  const root = dialog.getRootNode() as Document | ShadowRoot;
  return (dialog.getAttribute('aria-labelledby') ?? '').split(/\s+/).some(id => {
    const element = id && root.getElementById?.(id);
    return element && (hasText(element.textContent) || element.querySelector('[aria-label], img[alt]') !== null);
  });
}

/**
 * The behaviour of one modal dialog. The order of a change is: the request, the state and its report, the focus, then the
 * movement and its report; nothing waits for a movement. Make it when the dialog is in the document, and destroy it with the
 * component.
 *
 * A dialog inside another one lives with it: it waits while that one is closed, and closes when that one closes. Open in a
 * dialog that is closed nobody would see it, and it would still keep the reader from the whole page.
 *
 * The dialog acts on its own events only: `cancel` bubbles from a file input inside it, and React hands on both events of a
 * dialog inside it.
 */
export function createModal(dialog: HTMLDialogElement, settings: () => ModalSettings): Modal {
  const document = dialog.ownerDocument; const view = getView(dialog); const forgetPresses = view && watchPresses(document);
  /** While the dialog is open as a modal: what has to end with it. */
  let shown: CleanupScope | undefined; let endBody: (() => void) | undefined; let body: HTMLElement | undefined;
  let opener: HTMLElement | null = null; let previous: Element | null = null;
  let endMotion: (() => void) | undefined; let endWait: (() => void) | undefined; let backdrop = false; let answered = false; let destroyed = false;
  /** The opener that the component has named, with the number of presses until then. */
  let named: { control: HTMLElement; count: number } | undefined; const countPresses = () => presses.get(document)?.count ?? 0;

  const ask = (reason: CloseRequest['reason'], event: Event): boolean => {
    const { onCloseRequest } = settings(); if (!onCloseRequest) return true;
    const request = createCloseRequest(reason, event); onCloseRequest(request);
    return !request.defaultPrevented;
  };
  const requestClose: Modal['requestClose'] = (reason, event) => {
    if (!ask(reason, event)) return false;
    settings().onClose(); return true;
  };

  /** Escape is asked about at the key. The browser sends no second `cancel` that can be refused unless the reader has done
   * something else in between, so a dialog that stays open would close with the next Escape. */
  const escape = (event: Event) => {
    const { key, repeat, isComposing, keyCode, defaultPrevented } = event as KeyboardEvent;
    if (key !== 'Escape' || defaultPrevented || isComposing || keyCode === 229) return;
    // The key belongs to the closest open dialog around the focus, and to the one in front while nothing has the focus.
    const path = event.composedPath();
    const around = path.find(node => (node as Element).localName === 'dialog' && (node as HTMLDialogElement).open);
    if ((around ?? (isNowhere(path[0] as Element, document) ? getOpenModal(document) : null)) !== dialog || hasPlatformPanel(document)) return;
    // The dialog sends its events itself: the browser would hand the key on to a dialog behind this one, when it has joined
    // the two because nothing was pressed between their openings.
    event.preventDefault();
    // A key that is held down asks once.
    if (repeat || settings().closeOnEscape === false || !ask('escape', event)) return;
    answered = true;
    try { cancelDialog(dialog); } finally { answered = false; }
  };

  const followBody = () => {
    const next = [...dialog.querySelectorAll<HTMLElement>('.hw-dialog-body')].find(element => element.closest('dialog') === dialog);
    if (next === body && endBody) return;
    endBody?.(); body = next; endBody = next && observeScrollableBody(next, dialog.getAttribute('aria-labelledby')?.trim().split(/\s+/)[0] || null);
  };

  const isBeside = ({ clientX, clientY, target }: MouseEvent) => {
    if (target !== dialog) return false;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return clientX < left || clientX > right || clientY < top || clientY > bottom;
  };

  /** A dialog inside this one is not the panel that the finger pushes away. */
  const canSwipe = (event: PointerEvent, edge: SwipeEdge) => {
    const target = event.target as Element;
    if (settings().closeOnBackdrop === false || target.closest('dialog') !== dialog) return false;
    // Up and down the finger scrolls the body, so a panel at the lower edge is pushed by its header.
    return edge === 'start' || edge === 'end' || [...dialog.children].some(part => part.matches('header, .hw-drawer-header') && part.contains(target));
  };

  const settle = (open: boolean) => {
    endMotion?.();
    endMotion = afterMotion(dialog, () => { endMotion = undefined; settings().onOpenChangeComplete?.(open); });
  };

  const waitFor = (around: HTMLDialogElement) => {
    const observer = new view!.MutationObserver(() => { if (around.open) show(); });
    observer.observe(around, { attributeFilter: ['open'] });
    const end = endWait = () => { observer.disconnect(); endWait = undefined; };
    // Two that open together do so in one task.
    void Promise.resolve().then(() => {
      if (endWait === end && !around.open) warnInDevelopment(`${settings().component}\u0000around`, `Hawiyah: ${settings().component} is open inside a dialog that is closed, where nobody can see it. It opens with that dialog. Put it beside the dialog to show it alone.`);
    });
  };

  const show = () => {
    const again = shown !== undefined; shown?.destroy(); shown = undefined; endWait?.(); backdrop = false;
    const around = dialog.parentElement?.closest<HTMLDialogElement>('dialog:not([open])');
    if (around) { waitFor(around); return; }
    const { component, initialFocus, defaultFocus } = settings();
    // The state can stay open although the browser has closed the dialog. It opens again then, for the same opener.
    if (again) opener = modal.opener ?? opener; else {
      previous = document.activeElement; const pressed = presses.get(document)?.control ?? null;
      // An element around the pressed button can have the focus in its place, such as a dialog or the main part of the page.
      opener = modal.opener ?? (isNowhere(previous, document) || (pressed && previous !== pressed && previous!.contains(pressed)) ? pressed : previous as HTMLElement);
    }
    modal.opener = undefined;
    const marked = [...dialog.querySelectorAll('[autofocus]')].some(element => element.closest('dialog') === dialog);
    // The browser keeps the value of an earlier closing, and Escape would report it again.
    dialog.returnValue = '';
    openWithFocus(dialog, initialFocus !== undefined || marked ? initialFocus : defaultFocus?.(dialog) ?? undefined);
    if (!dialog.open) return;
    shown = createCleanup();
    shown.add(lockPageScroll(dialog)); shown.add(observeVisibleArea(dialog));
    shown.add(() => { endBody?.(); endBody = body = undefined; }); followBody();
    shown.listen(view!, 'keydown', escape);
    shown.add(bindSwipeDismiss(dialog, { canStart: canSwipe, onDismiss: event => requestClose('swipe', event) }));
    if (view!.ResizeObserver) {
      // A page that is put aside, as KeepAlive of Vue and a router of Angular do, takes the dialog out of the document. No
      // event says so, and the page would stay locked.
      const observer = new view!.ResizeObserver(() => { if (!dialog.isConnected && dialog.open) dialog.close(); });
      observer.observe(dialog); shown.add(() => observer.disconnect());
    }
    if (!hasName(dialog)) warnInDevelopment(`${component}\u0000name`, `Hawiyah: ${component} opened a dialog that nothing names. A screen reader says the name when a dialog opens: give it a title, "aria-label" or "aria-labelledby".`);
    settle(true);
  };

  const returnFocus = (report: boolean) => {
    const { component, finalFocus } = settings(); const [from, before] = [opener, previous]; opener = previous = null;
    // Asked now, when the state has changed: the button of the next row is there only after this one has gone.
    const target = typeof finalFocus === 'function' ? finalFocus() : finalFocus;
    if (target && restoreFocusAfterClose(dialog, target, before)) return;
    if (restoreFocusAfterClose(dialog, from, before) || !report || !from || finalFocus !== undefined) return;
    const { activeElement } = document;
    if (isNowhere(activeElement, document) || dialog.contains(activeElement)) warnInDevelopment(`${component}\u0000finalFocus`, `Hawiyah: ${component} closed, but the element that had opened it is gone or cannot take the focus. Give "finalFocus", for example the next row or the heading of the list, so that the reader does not start at the top of the page.`);
  };

  const hide = (report: boolean) => {
    const scope = shown; shown = undefined; backdrop = false;
    scope?.destroy();
    // The innermost one closes first, so that the browser gives the focus back step by step.
    for (const inside of [...dialog.querySelectorAll('dialog')].reverse()) if (isModal(inside)) inside.close();
    if (dialog.open) dialog.close();
    returnFocus(report);
    if (report) settle(false);
  };

  const modal: Modal = {
    get opener() { return named && named.count === countPresses() ? named.control : undefined; },
    set opener(control) { named = control ? { control, count: countPresses() } : undefined; },
    sync(open) {
      if (destroyed || !view) return;
      if (open) { if (!dialog.open) show(); return; }
      modal.opener = undefined; endWait?.();
      if (shown) hide(true);
    },
    refresh() { if (shown) followBody(); },
    requestClose,
    cancel(event) {
      if (event.target !== dialog) return false;
      backdrop = false;
      if (event.defaultPrevented) return false;
      // The Back gesture, an assistive technology, and a key that the page does not see arrive with this event alone.
      if (settings().closeOnEscape !== false && (answered || !event.cancelable || ask('escape', event))) return shown !== undefined;
      event.preventDefault(); return false;
    },
    closed(event) {
      // The browser reports the closing in a later task: a dialog that is open again by then has not closed.
      if (event.target !== dialog || dialog.open) return false;
      backdrop = false; return shown !== undefined;
    },
    pointerDown(event) { backdrop = !event.defaultPrevented && event.button === 0 && isBeside(event); },
    pointerCancel() { backdrop = false; },
    click(event) {
      // A press that begins in the content and ends beside the dialog, for example while selecting a text, does not close it.
      const began = backdrop; backdrop = false;
      if (began && dialog.open && !event.defaultPrevented && settings().closeOnBackdrop !== false && isBeside(event)) requestClose('backdrop', event);
    },
    destroy() {
      if (destroyed) return;
      if (shown) hide(false);
      destroyed = true; endWait?.(); endMotion?.(); forgetPresses?.();
    },
  };
  return modal;
}
