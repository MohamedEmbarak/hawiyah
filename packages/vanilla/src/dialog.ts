import type { CloseRequest, FocusTarget } from '@hawiyah/core';
import { createCleanup, createModal, isDisabled, type ModalSettings } from '@hawiyah/core/internal';
import { emit, eventElement, remember } from './dom.js';
import { componentOf } from './provider.js';

export interface DialogOptions {
  /** Whether a press beside the dialog closes it: the option, else data-hw-close-on-backdrop, else true. */
  closeOnBackdrop?: boolean;
  /** Whether Escape and the Back gesture close it: the option, else data-hw-close-on-escape, else true. */
  closeOnEscape?: boolean;
  /** What takes the focus on every opening: the option, else data-hw-initial-focus, which is "title" or a selector inside the
   * dialog. Without it the browser follows an autofocus attribute of the content, else it takes the first control. */
  initialFocus?: 'title' | FocusTarget;
  /** What takes the focus after closing, in place of the element that opened the dialog: the option, else
   * data-hw-final-focus, a selector for the document. A function is called when the state has changed. */
  finalFocus?: FocusTarget;
  onOpenChange?: (open: boolean) => void;
  /** Called before Escape, a press beside the dialog, a close button or a swipe closes it. `request.preventDefault()` keeps it open. */
  onCloseRequest?: (request: CloseRequest) => void;
  /** Called with the state that was reached when the movement of opening or closing has ended. */
  onOpenChangeComplete?: (open: boolean) => void;
}

export interface DialogController {
  readonly open: boolean;
  show(trigger?: HTMLElement): void;
  /** Closes the dialog without a close request: the application has decided. */
  close(returnValue?: string): void;
  destroy(): void;
}

/** Uses native modal focus containment and the browser's top layer. */
export function createDialog(dialog: HTMLDialogElement, options: DialogOptions = {}): DialogController { return connectDialog(dialog, options, { component: 'Dialog', asks: true }); }

/** What a component decides for its dialog: the name in warnings, whether a way out is reported before it is used, and what
 * takes the first focus when the application names nothing. */
interface DialogKind extends Pick<ModalSettings, 'component' | 'defaultFocus'> { asks: boolean }
/** The controller of every native dialog. Internal: not exported from index.ts. */
export function connectDialog(dialog: HTMLDialogElement, options: DialogOptions, { component, asks, defaultFocus }: DialogKind): DialogController {
  if (dialog.localName !== 'dialog') throw new Error(`Hawiyah: create${component} requires a native dialog element.`);
  const scope = createCleanup(); const { dataset, ownerDocument } = dialog;
  let openedHere = false; let notifiedOpen = dialog.open; let returnValue: string | undefined;
  const { hwInitialFocus: initial, hwFinalFocus: final } = dataset;
  const modal = createModal(dialog, () => ({
    component: dataset.hw ? componentOf(dialog) : component, defaultFocus,
    closeOnBackdrop: options.closeOnBackdrop ?? dataset.hwCloseOnBackdrop !== 'false', closeOnEscape: options.closeOnEscape ?? dataset.hwCloseOnEscape !== 'false',
    initialFocus: options.initialFocus ?? (initial === 'title' ? initial : initial ? () => dialog.querySelector<HTMLElement>(initial) : options.initialFocus),
    finalFocus: options.finalFocus ?? (final ? () => ownerDocument.querySelector<HTMLElement>(final) : options.finalFocus),
    onCloseRequest: asks ? request => {
      if (emit<'Dialog'>(dialog, { closeRequest: request }, { cancelable: true })?.defaultPrevented) request.preventDefault();
      options.onCloseRequest?.(request);
    } : undefined,
    onClose: () => close(returnValue),
    // A dialog inside a closed one opens with that one, later than `show()`.
    onOpenChangeComplete(open) { notify(); emit<'Dialog'>(dialog, { openChangeComplete: open }); options.onOpenChangeComplete?.(open); },
  }));
  const notify = () => {
    if (notifiedOpen === dialog.open) return;
    notifiedOpen = dialog.open;
    emit<'Dialog'>(dialog, { open: dialog.open });
    options.onOpenChange?.(dialog.open);
  };
  /** Reports a closing, whoever closed the dialog, and gives the focus back. */
  const finishClose = () => { if (dialog.open) return; openedHere = false; notify(); modal.sync(false); };
  const close = (value?: string) => {
    if (scope.destroyed) return;
    if (dialog.open) dialog.close(value);
    finishClose();
  };
  const show = (opener?: HTMLElement) => {
    if (scope.destroyed || dialog.open) return;
    if (typeof dialog.showModal !== 'function') throw new Error('Hawiyah: this browser must support HTMLDialogElement.showModal().');
    modal.opener = opener; modal.sync(true);
    openedHere = true;
    notify();
  };
  if (!(options.closeOnEscape ?? dataset.hwCloseOnEscape !== 'false')) { remember(scope, dialog, ['closedby']); dialog.setAttribute('closedby', 'none'); }
  scope.listen(ownerDocument, 'click', event => {
    const opener = eventElement(event)?.closest<HTMLElement>('[data-hw-dialog-open]');
    if (!opener || !dialog.id || opener.dataset.hwDialogOpen !== dialog.id || isDisabled(opener)) return;
    event.preventDefault(); show(opener);
  });
  scope.listen(dialog, 'click', event => {
    const closer = event.defaultPrevented ? null : eventElement(event)?.closest<HTMLElement>('[data-hw-dialog-close]');
    if (closer && closer.closest('dialog') === dialog && !isDisabled(closer)) {
      // The button can stand in a form around the content, which it does not send.
      event.preventDefault(); returnValue = closer.dataset.hwDialogClose;
      try { modal.requestClose('close-button', event); } finally { returnValue = undefined; }
    }
    modal.click(event as MouseEvent);
  });
  scope.listen(dialog, 'pointerdown', event => modal.pointerDown(event as PointerEvent));
  scope.listen(dialog, 'pointercancel', () => modal.pointerCancel());
  // The browser closes the dialog after a cancel event that nobody prevents. That and a form with method="dialog" emit close.
  scope.listen(dialog, 'cancel', event => { modal.cancel(event); });
  scope.listen(dialog, 'close', event => { if (event.target === dialog) { modal.closed(event); finishClose(); } });
  return {
    get open() { return dialog.open; }, show, close,
    destroy() {
      if (scope.destroyed) return;
      if (openedHere && dialog.open) close();
      modal.destroy(); scope.destroy();
    },
  };
}
