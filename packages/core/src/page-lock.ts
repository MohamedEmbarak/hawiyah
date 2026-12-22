// The open modal dialogs of a page, in the order in which they opened. The page behind them does not scroll, the last one
// alone darkens it, and what has to be heard or seen in front of everything asks here which dialog that is.

import { getView } from './browser-view.js';

type ModalListener = (modal: HTMLDialogElement | null) => void;
interface ModalRecord {
  /** One entry for each lock: a dialog that was locked twice waits for both releases. */
  readonly order: Array<{ readonly dialog: HTMLDialogElement }>;
  readonly listeners: Set<ModalListener>;
  /** What the attribute of the root element held before the first lock, for example that of a second copy of this file. */
  before: string | null;
}

const LOCKED = 'data-hw-scroll-locked';
const COVERED = 'data-hw-covered';
const records = new WeakMap<Document, ModalRecord>();
/** Dialogs of the library that were released. They count as closed, although some close a moment later. */
const released = new WeakSet<HTMLDialogElement>();

function recordOf(document: Document): ModalRecord {
  let record = records.get(document);
  if (!record) records.set(document, record = { order: [], listeners: new Set(), before: null });
  return record;
}

function orderChanged(document: Document, { order, listeners }: ModalRecord): void {
  const last = order.at(-1)?.dialog;
  for (const { dialog } of order) dialog.toggleAttribute(COVERED, dialog !== last);
  const modal = getOpenModal(document);
  for (const listener of [...listeners]) listener(modal);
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
  const document = dialog.ownerDocument; const root = document.documentElement; const record = recordOf(document); const { order } = record; const lock = { dialog };
  if (!order.length) {
    record.before = root.getAttribute(LOCKED);
    root.setAttribute(LOCKED, view.innerWidth > root.clientWidth ? 'gutter' : '');
  }
  released.delete(dialog); order.push(lock); orderChanged(document, record);
  return () => {
    const index = order.indexOf(lock); if (index < 0) return;
    order.splice(index, 1);
    if (!order.some(other => other.dialog === dialog)) { released.add(dialog); dialog.removeAttribute(COVERED); }
    if (!order.length) { if (record.before === null) root.removeAttribute(LOCKED); else root.setAttribute(LOCKED, record.before); }
    orderChanged(document, record);
  };
}

/**
 * The modal dialog in front: the last one that was locked and is still open. When the library has none open, it is the last
 * open modal of the page, which the application opened with its own code. `null` without a modal.
 */
export function getOpenModal(document: Document): HTMLDialogElement | null {
  const order = records.get(document)?.order ?? [];
  // A dialog reports its closing in a later task. Until then it is still in the order, but no longer open.
  for (let index = order.length - 1; index >= 0; index -= 1) { const { dialog } = order[index]!; if (dialog.open && dialog.isConnected) return dialog; }
  try { return [...document.querySelectorAll<HTMLDialogElement>('dialog:modal')].filter(dialog => !released.has(dialog)).at(-1) ?? null; } catch { return null; }
}

/**
 * Runs `listener` with the modal in front whenever the order of the open modals changes, and when a dialog closes that the
 * application opened with its own code. The opening of such a dialog is not reported: ask `getOpenModal` at the moment that
 * counts. The returned function ends it.
 */
export function observeOpenModal(document: Document, listener: ModalListener): () => void {
  if (!getView(document)) return () => {};
  const { order, listeners } = recordOf(document); const report: ModalListener = modal => listener(modal);
  // The close event does not bubble, but the capture phase passes the document. Dialogs in the order report themselves.
  const closed = ({ target }: Event) => { if ((target as Element).localName === 'dialog' && !order.some(({ dialog }) => dialog === target)) report(getOpenModal(document)); };
  listeners.add(report); document.addEventListener('close', closed, true);
  return () => { listeners.delete(report); document.removeEventListener('close', closed, true); };
}
