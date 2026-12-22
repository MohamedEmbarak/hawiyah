import { afterEach, beforeEach, expect, it } from 'vitest';
import { createDialog } from '../src/dialog.js';

// As in a browser, closing returns focus at once and the close event follows in a later task.
beforeEach(() => {
  const before = new WeakMap<HTMLDialogElement, HTMLElement>();
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { before.set(this, document.activeElement as HTMLElement); this.open = true; this.querySelector('button')!.focus(); } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; before.get(this)?.focus(); setTimeout(() => this.dispatchEvent(new Event('close'))); } });
  document.body.innerHTML = '<button id="opener" data-hw-dialog-open="review">Open</button><dialog id="review"><button>Close</button></dialog><input>';
});
afterEach(() => document.body.replaceChildren());
const settled = () => new Promise(resolve => setTimeout(resolve, 5));
const parts = () => ({ opener: document.querySelector<HTMLButtonElement>('#opener')!, dialog: document.querySelector('dialog')!, field: document.querySelector('input')! });

it('[dialog-focus] a closed dialog returns focus to the button that opened it, focused or not', async () => {
  const { opener, dialog } = parts(); const controller = createDialog(dialog);
  opener.focus(); opener.click(); dialog.close(); await settled(); expect(document.activeElement).toBe(opener);
  // Safari does not focus a button that is clicked.
  opener.blur(); opener.click(); dialog.close(); await settled(); expect(document.activeElement).toBe(opener);
  opener.blur(); controller.show(opener); controller.close(); await settled(); expect(document.activeElement).toBe(opener);
  controller.destroy();
});

it('[dialog-reopen] a dialog that opens again before the close event arrives stays open', async () => {
  const { opener, dialog } = parts(); const asked: boolean[] = [], controller = createDialog(dialog, { onOpenChange: open => asked.push(open) });
  controller.show(opener); controller.close(); controller.show(opener); expect(asked).toEqual([true, false, true]);
  await settled(); expect(dialog.open).toBe(true); expect(asked).toEqual([true, false, true]);
  controller.close(); await settled(); expect(document.activeElement).toBe(opener); controller.destroy();
});

it('[dialog-focus] focus that moves on before the close event arrives stays', async () => {
  const { opener, dialog, field } = parts(); const controller = createDialog(dialog);
  opener.focus(); opener.click(); dialog.close(); field.focus(); await settled(); expect(document.activeElement).toBe(field);
  controller.destroy();
});

it('[dialog-focus] the application can move focus from onOpenChange', async () => {
  const { opener, dialog, field } = parts(); const controller = createDialog(dialog, { onOpenChange: open => { if (!open) field.focus(); } });
  opener.focus(); opener.click(); controller.close(); await settled(); expect(document.activeElement).toBe(field);
  controller.destroy();
});
