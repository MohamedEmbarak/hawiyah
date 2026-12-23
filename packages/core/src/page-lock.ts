// The open modal dialogs of a page, in the order in which they opened. The page behind them does not scroll, the last one
// alone darkens it, and what has to be heard or seen in front of everything asks here which dialog that is.

import { getView } from './browser-view.js';

type ModalListener = (modal: HTMLDialogElement | null) => void;
interface ModalLock {
  readonly dialog: HTMLDialogElement;
  /** The modals that the application had open before with its own code. Every other one of them is in front. */
  readonly behind: ReadonlySet<HTMLDialogElement>;
}
interface ModalRecord {
  /** One entry for each lock: a dialog that was locked twice waits for both releases. */
  readonly order: ModalLock[];
  readonly listeners: Set<ModalListener>;
  /** What the attribute of the root element held before the first lock, for example that of a second copy of this file. */
  before: string | null;
}

const LOCKED = 'data-hw-scroll-locked';
const COVERED = 'data-hw-covered';
const records = new WeakMap<Document, ModalRecord>();
/** Dialogs of the library that were released while they were open, because the component closes them right after. They count as
 * closed, and the close event that the browser sends later is no news. */
const released = new WeakSet<HTMLDialogElement>();

function recordOf(document: Document): ModalRecord {
  let record = records.get(document);
  if (!record) records.set(document, record = { order: [], listeners: new Set(), before: null });
  return record;
}

function tell(document: Document, { listeners }: ModalRecord): void {
  const modal = getOpenModal(document);
  for (const listener of [...listeners]) listener(modal);
}

function orderChanged(document: Document, record: ModalRecord): void {
  const last = record.order.at(-1)?.dialog;
  for (const { dialog } of record.order) dialog.toggleAttribute(COVERED, dialog !== last);
  tell(document, record);
}

/** The close event does not bubble, but the capture phase passes the document. A dialog in the order reports itself. */
function dialogClosed({ target, currentTarget }: Event): void {
  const document = currentTarget as Document; const record = recordOf(document); const dialog = target as HTMLDialogElement;
  if (dialog.localName === 'dialog' && !released.delete(dialog) && !record.order.some(lock => lock.dialog === dialog)) tell(document, record);
}

/** The open modals that the application opened with its own code, in the order of the page. */
function modalsOfApplication(document: Document): HTMLDialogElement[] {
  const order = records.get(document)?.order;
  try { return [...document.querySelectorAll<HTMLDialogElement>('dialog:modal')].filter(dialog => !released.has(dialog) && !order?.some(lock => lock.dialog === dialog)); } catch { return []; }
}

/**
 * Keeps the page still while `dialog` is open as a modal. Call it directly after `showModal()`; the returned function
 * releases the page, and calling that again does nothing. The first lock of a document writes `data-hw-scroll-locked` on the
 * root element, the last release removes it. The value is `gutter` when the scroll bar of the page takes space, so that the
 * stylesheet keeps this space and nothing moves sideways. Every open modal but the last carries `data-hw-covered`, because
 * one backdrop is enough. Neither an inline style nor the scroll position changes.
 */
export function lockPageScroll(dialog: HTMLDialogElement): () => void {
  const view = getView(dialog); if (!view) return () => {};
  const document = dialog.ownerDocument; const root = document.documentElement; const record = recordOf(document); const { order, listeners } = record;
  if (!order.length) {
    record.before = root.getAttribute(LOCKED);
    root.setAttribute(LOCKED, view.innerWidth > root.clientWidth ? 'gutter' : '');
  }
  released.delete(dialog); const lock = { dialog, behind: new Set(modalsOfApplication(document)) };
  // One that opens at once with a dialog inside it opens after that one and stands behind it, as `openWithFocus` arranges it.
  const isInside = (other: ModalLock) => other.dialog !== dialog && dialog.contains(other.dialog);
  order.splice(0, order.length, ...order.filter(other => !isInside(other)), lock, ...order.filter(isInside)); orderChanged(document, record);
  return () => {
    const index = order.indexOf(lock); if (index < 0) return;
    order.splice(index, 1);
    if (!order.some(other => other.dialog === dialog)) {
      dialog.removeAttribute(COVERED);
      // One that stays open belongs to the application from now on.
      if (dialog.open) { released.add(dialog); void Promise.resolve().then(() => { if (dialog.open || !listeners.size) released.delete(dialog); }); }
    }
    if (!order.length) { if (record.before === null) root.removeAttribute(LOCKED); else root.setAttribute(LOCKED, record.before); }
    orderChanged(document, record);
  };
}

/**
 * The modal dialog in front: the last one that was locked and is still open, or one that the application has opened after it
 * with its own code. Of several such dialogs it is the last one in the page. `null` without a modal.
 */
export function getOpenModal(document: Document): HTMLDialogElement | null {
  // A dialog reports its closing in a later task. Until then it is still in the order, but no longer open.
  const last = records.get(document)?.order.filter(({ dialog }) => dialog.open && dialog.isConnected).at(-1);
  return modalsOfApplication(document).filter(dialog => !last?.behind.has(dialog)).at(-1) ?? last?.dialog ?? null;
}

/**
 * Runs `listener` with the modal in front whenever the order of the open modals changes, and when a dialog closes that the
 * application opened with its own code. The opening of such a dialog is not reported: ask `getOpenModal` at the moment that
 * counts. The returned function ends it.
 */
export function observeOpenModal(document: Document, listener: ModalListener): () => void {
  if (!getView(document)) return () => {};
  const { listeners } = recordOf(document); const report: ModalListener = modal => listener(modal);
  if (!listeners.size) document.addEventListener('close', dialogClosed, true);
  listeners.add(report);
  return () => { listeners.delete(report); if (!listeners.size) document.removeEventListener('close', dialogClosed, true); };
}
