import { announce } from '@hawiyah/core';
import type { FocusTarget } from '@hawiyah/core';
import { createCleanup, createConfirmQuestion, getConfirmFocus, hasText, holdFields, type CleanupScope } from '@hawiyah/core/internal';
import { connectDialog } from './dialog.js';
import type { DialogController, DialogOptions } from './dialog.js';
import { emit, remember, required, requireText, text } from './dom.js';
import { bindSettings } from './provider.js';

export interface ConfirmDialogOptions extends Pick<DialogOptions, 'initialFocus' | 'finalFocus' | 'onOpenChange' | 'onOpenChangeComplete'> {
  /** Said to screen readers when the work begins (data-hw-loading-message). Required for `setLoading(true)`. */
  loadingMessage?: string;
  /** The reader confirmed. The dialog stays open until the application closes it. `data` holds the fields of a form around the
   * body and the footer, and is empty without one. */
  onConfirm?: (data: FormData) => void;
}
/** The texts of one question, in place of those that stand in the markup. */
export interface ConfirmDialogQuestion { title?: string; description?: string; confirmLabel?: string; cancelLabel?: string; finalFocus?: FocusTarget }
export interface ConfirmDialogController extends DialogController {
  readonly loading: boolean;
  /** The application works on the answer: the button stays where it is and keeps the focus, and nothing closes the dialog. The
   * state ends when the application closes the dialog. */
  setLoading(loading: boolean): void;
  /** Asks and waits: `true` after the confirm button, `false` after Cancel or Escape, after `destroy()`, and when another question
   * comes before the answer. The dialog closes with the answer, and `onConfirm` is not called. */
  confirm(question?: ConfirmDialogQuestion): Promise<boolean>;
}

/** Puts `value` in the place of the text of an element until the scope ends. An icon beside that text stays. */
function replaceText(scope: CleanupScope, element: HTMLElement | null, value: string | undefined): void {
  if (!element || !hasText(value)) return;
  const nodes = [...element.childNodes], alone = nodes.find(node => node.nodeType === 3 && hasText(node.nodeValue) && node.nodeValue!.trim() === element.textContent!.trim());
  if (alone) { const held = alone.nodeValue; alone.nodeValue = value!; scope.add(() => { alone.nodeValue = held; }); return; }
  element.textContent = value!; scope.add(() => element.replaceChildren(...nodes));
}

/** Asks before something that cannot be taken back, or lets the reader take note of a message. On authored markup: the button with
 * data-hw-dialog-confirm confirms, and one with data-hw-dialog-close, where there is one, cancels. An answer has to be given: a
 * press beside the dialog does not close it. */
export function createConfirmDialog(dialog: HTMLDialogElement, options: ConfirmDialogOptions = {}): ConfirmDialogController {
  const button = required<HTMLButtonElement>(dialog, '[data-hw-dialog-confirm]'), around = button.closest('form');
  // The dialog can stand inside a form of the application, which an answer never sends.
  const form = around && dialog.contains(around) ? around : null;
  const scope = createCleanup(), question = createConfirmQuestion();
  bindSettings(scope, dialog, 'ConfirmDialog');
  let work: CleanupScope | undefined, texts = createCleanup(), asked: ConfirmDialogQuestion | undefined;
  const own = (selector: string) => [...dialog.querySelectorAll<HTMLElement>(selector)].filter(element => element.closest('dialog') === dialog);
  const named = (attribute: string) => dialog.ownerDocument.getElementById(dialog.getAttribute(attribute)?.trim().split(/\s+/)[0] ?? '');
  const restore = () => { texts.destroy(); texts = createCleanup(); asked = undefined; };
  const setLoading = (loading: boolean) => {
    if (scope.destroyed || loading === (work !== undefined)) return;
    work?.destroy(); work = undefined;
    if (!loading) return;
    const held = work = createCleanup();
    for (const element of [button, ...own('[data-hw-dialog-close]')]) { remember(held, element, ['aria-busy', 'aria-disabled']); element.setAttribute('aria-disabled', 'true'); }
    button.setAttribute('aria-busy', 'true'); remember(held, dialog, ['closedby']); dialog.setAttribute('closedby', 'none');
    if (form) held.add(holdFields(form));
    const message = text(dialog, 'loadingMessage', options.loadingMessage);
    if (requireText('ConfirmDialog', 'loadingMessage', message, 'loading is true')) announce(message!);
  };
  const controller = connectDialog(dialog, {
    closeOnBackdrop: false, get closeOnEscape() { return !work; }, initialFocus: options.initialFocus, get finalFocus() { return asked?.finalFocus ?? options.finalFocus; },
    onOpenChange(open) {
      if (!open) { setLoading(false); question.answer(false); } else if (!question.open) restore();
      options.onOpenChange?.(open);
    },
    onOpenChangeComplete(open) { if (!open) restore(); options.onOpenChangeComplete?.(open); },
  }, { component: 'ConfirmDialog', asks: false, defaultFocus: () => getConfirmFocus(dialog, dialog.dataset.tone) });
  const accept = (data: FormData) => {
    if (work) return;
    if (question.open) { question.answer(true); controller.close(); return; }
    emit<'ConfirmDialog'>(dialog, { confirm: data }); options.onConfirm?.(data);
  };
  remember(scope, dialog, ['role']); dialog.setAttribute('role', 'alertdialog');
  remember(scope, button, ['type']); button.type = form ? 'submit' : 'button';
  if (form) scope.listen(form, 'submit', event => { if (event.target !== form) return; event.preventDefault(); accept(new FormData(form)); });
  else scope.listen(button, 'click', event => { if (!event.defaultPrevented) accept(new FormData()); });
  return {
    get open() { return controller.open; }, get loading() { return work !== undefined; }, setLoading, show: controller.show, close: controller.close,
    confirm(next = {}) {
      if (scope.destroyed) return Promise.resolve(false);
      // The dialog closes between two questions: a screen reader says a dialog when it opens, not when its text changes.
      controller.close(); restore();
      return question.ask(() => {
        asked = next;
        replaceText(texts, named('aria-labelledby'), next.title); replaceText(texts, named('aria-describedby'), next.description);
        replaceText(texts, button, next.confirmLabel); replaceText(texts, own('[data-hw-dialog-close]')[0] ?? null, next.cancelLabel);
        controller.show();
      });
    },
    destroy() {
      if (scope.destroyed) return;
      controller.destroy(); question.answer(false); setLoading(false); restore(); scope.destroy();
    },
  };
}
