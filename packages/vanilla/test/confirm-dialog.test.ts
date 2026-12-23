import { afterEach, expect, it, vi } from 'vitest';
import { createConfirmDialog, enhance, type ConfirmDialogOptions } from '../src/index.js';
import { at } from '../../../tests/helpers/dialog-cases';
import { CONFIRM_MARKUP, confirmDialogCases, FIELD, fieldsOf, type ConfirmCase, type MountConfirm, type MountQuestions } from '../../../tests/helpers/confirm-dialog-cases';
import { stubNativeDialog } from '../../../tests/helpers/native-dialog';

const run = async (action: () => unknown) => { action(); await new Promise(resolve => setTimeout(resolve)); };
/** The markup of the contract as an application writes it, with the marks for the controller. */
const authored = (id: string, { tone, cancelLabel, content }: ConfirmCase = {}) => CONFIRM_MARKUP({ tone, cancel: cancelLabel !== undefined, field: content ? FIELD : '' }).replace(' role="alertdialog"', '').replace('<dialog', `<dialog id="${id}"`)
  .replace('aria-describedby="description"', `aria-describedby="${id}-description"`).replace('aria-labelledby="title"', `aria-labelledby="${id}-title"`).replace('<h2 id="title"', `<h2 id="${id}-title"`).replace('<p id="description"', `<p id="${id}-description"`)
  .replace(/(<button[^>]*)>Keep it/, '$1 data-hw-dialog-close>Keep it').replace(/(<button[^>]*)>Delete/, '$1 data-hw-dialog-confirm>Delete');
const page = (html: string) => { const container = document.createElement('div'); container.innerHTML = html; document.body.append(container); return container; };

const mount: MountConfirm = async options => {
  const container = page(`<button id="opener" data-hw-dialog-open="ask">Open</button><button id="next">Next</button>${authored('ask', options)}`), log: string[] = [], dialog = at<HTMLDialogElement>('ask');
  const controller = createConfirmDialog(dialog, { initialFocus: options.initialFocus, onOpenChange: open => log.push(`open:${open}`), onConfirm: data => log.push(`confirm:${fieldsOf(data)}`) });
  return { log, run, unmount: async () => { controller.destroy(); container.remove(); }, update: next => run(() => {
    if ('loadingMessage' in next) { if (next.loadingMessage) dialog.dataset.hwLoadingMessage = next.loadingMessage; else delete dialog.dataset.hwLoadingMessage; }
    if (next.tone) dialog.dataset.tone = next.tone; if (next.loading !== undefined) controller.setLoading(next.loading); if (next.open === false) controller.close();
  }) };
};
const mountQuestions: MountQuestions = async () => {
  const container = page(`<button id="opener">Open</button><button id="other">Other</button>${authored('first', { cancelLabel: 'Keep it' })}${authored('second', { cancelLabel: 'Keep it' })}`), dialogs = ['first', 'second'].map(id => createConfirmDialog(at<HTMLDialogElement>(id)));
  return { run, unmount: async () => { for (const dialog of dialogs) dialog.destroy(); container.remove(); }, ask: (index, options) => dialogs[index]!.confirm(options) };
};
confirmDialogCases('vanilla', mount, mountQuestions);

afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
const make = (html: string, options?: ConfirmDialogOptions) => { stubNativeDialog(); page(html); const dialog = at<HTMLDialogElement>('ask'); return { dialog, controller: createConfirmDialog(dialog, options) }; };
it('[CONFIRM-EVENT-01] hw:change carries the answer, and never a close request', () => {
  const details: string[] = []; const { dialog, controller } = make(authored('ask', { cancelLabel: 'Keep it', content: true })); dialog.addEventListener('hw:change', event => { const { detail } = event as CustomEvent; details.push(...Object.keys(detail)); if (detail.confirm) details.push(fieldsOf(detail.confirm)); });
  controller.show(); at<HTMLInputElement>('reason').value = 'moved'; at<HTMLInputElement>('reason').form!.requestSubmit(); expect(details).toEqual(['open', 'confirm', 'reason=moved']);
  document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true })); expect(details.slice(3)).toEqual(['open']); expect(dialog.open).toBe(false); controller.destroy();
});
it('[CONFIRM-DESTROY-01] destroy gives the markup back as it was written, also at work and with the texts of a question', async () => {
  const html = authored('ask', { cancelLabel: 'Keep it', content: true }).replace('>Delete<', '><span class="hw-icon"></span>Delete<'); const { dialog, controller } = make(html, { loadingMessage: 'Deleting' }); const before = html.replace(/ type="\w+"/g, '');
  const answer = controller.confirm({ title: 'Delete the file?', confirmLabel: 'Delete the file' }); const confirm = dialog.querySelector('[data-hw-dialog-confirm]')!; expect(confirm.querySelector('.hw-icon')).not.toBeNull(); expect(confirm.textContent).toBe('Delete the file');
  controller.setLoading(true); expect(controller.loading).toBe(true); controller.destroy(); expect(await answer).toBe(false); expect(controller.loading).toBe(false); expect(await controller.confirm()).toBe(false);
  dialog.querySelectorAll('[data-hw-announcer]').forEach(region => region.remove()); const shown = document.createElement('div'); shown.innerHTML = before; for (const button of dialog.querySelectorAll('button')) button.removeAttribute('type'); expect(dialog.isEqualNode(shown.firstElementChild)).toBe(true);
});
it('[CONFIRM-NESTED-01] inside a form of the application an answer sends nothing of it, and work leaves its fields alone', () => {
  const { dialog, controller } = make(`<form id="outer"><input id="name" name="name">${authored('ask', { cancelLabel: 'Keep it' }).replace(/ type="button"/g, '')}</form>`, { loadingMessage: 'Deleting' }); const submitted = vi.fn((event: Event) => event.preventDefault()); at('outer').addEventListener('submit', submitted);
  controller.show(); dialog.querySelector<HTMLElement>('[data-hw-dialog-confirm]')!.click(); expect(submitted).not.toHaveBeenCalled(); controller.setLoading(true); expect(at<HTMLInputElement>('name').readOnly).toBe(false);
  // Closing ends the state: the next opening starts at rest.
  controller.close(); expect(controller.loading).toBe(false); controller.destroy();
});
it('[CONFIRM-ENHANCE-01] enhance makes it from data-hw="confirm-dialog" and gives the text of the work', async () => {
  stubNativeDialog(); page(`<button id="opener" data-hw-dialog-open="ask">Open</button>${authored('ask', { cancelLabel: 'Keep it' }).replace('<dialog', '<dialog data-hw="confirm-dialog"')}`); const stop = enhance(document.body, { texts: { loadingMessage: 'Working' } });
  at('opener').click(); expect(at<HTMLDialogElement>('ask').open).toBe(true); expect(at('ask').getAttribute('role')).toBe('alertdialog'); stop(); expect(at<HTMLDialogElement>('ask').open).toBe(false);
});
