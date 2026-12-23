// What a ConfirmDialog does in the four adapters. Each adapter mounts it in its own way and runs the same cases.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings, toneIcons, type ConfirmOptions } from '../../packages/core/dist/index.js';
import { giveBox } from '../../packages/core/test/fixtures/layout';
import { at, markup } from './dialog-cases';
import { focusPath, stubNativeDialog } from './native-dialog';

export interface ConfirmCase {
  open?: boolean; tone?: keyof typeof toneIcons; cancelLabel?: string; loading?: boolean; loadingMessage?: string; initialFocus?: 'title';
  /** A required field `#reason` with the name "reason" between the description and the buttons. */
  content?: boolean;
  /** Whether the application gives the texts. */
  texts?: boolean;
}
/**
 * The page of a case. `#opener` opens the dialog "Delete the request?", described by "It cannot be restored.", with the buttons
 * "Keep it" and "Delete". `#next` stands behind it. The application closes the dialog only when a case says so.
 */
export interface MountedConfirm {
  /** What the application heard, in order: `open:<state>` and `confirm:<fields>`. */
  log: string[];
  update(options: ConfirmCase): Promise<void>;
  /** What the reader or the browser does, with everything that follows from it. */
  run(action: () => unknown): Promise<void>;
  unmount(): Promise<void>;
}
export type MountConfirm = (options: ConfirmCase) => Promise<MountedConfirm>;
/** The page of a question: two dialogs, and what asks through each of them. `#opener` and `#other` have no listeners. */
export interface MountedQuestions {
  ask(index: 0 | 1, options: ConfirmOptions): Promise<boolean>;
  run(action: () => unknown): Promise<void>;
  /** The dialogs leave the page. */
  unmount(): Promise<void>;
}
export type MountQuestions = () => Promise<MountedQuestions>;

export const texts = { title: 'Delete the request?', description: 'It cannot be restored.', confirmLabel: 'Delete' } as const;
export const fieldsOf = (data: FormData) => [...data].map(([name, value]) => `${name}=${String(value)}`).join('&');
const dialog = () => document.querySelector<HTMLDialogElement>('dialog[open]') ?? document.querySelector('dialog')!;
const buttons = () => [...dialog().querySelectorAll<HTMLButtonElement>('footer > button')];
const confirmButton = () => buttons().at(-1)!, cancelButton = () => buttons()[0]!;
const escape = () => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true }));
const pressBeside = () => {
  giveBox(dialog(), { left: 100, top: 100, width: 200, height: 200 });
  for (const type of ['pointerdown', 'click']) dialog().dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: 20, clientY: 20, button: 0 }));
};
const said = () => document.querySelector('dialog[open] > [data-hw-announcer][role="status"]')?.textContent ?? '';
const icon = (name: string) => `<span class="hw-icon" data-icon="${name}"></span>`;
const button = (label: string, variant: string, type = 'button') => `<button class="hw-button" data-size="md" data-variant="${variant}" type="${type}">${label}</button>`;
/** The markup of the contract. Ids are named after what they belong to. */
export const CONFIRM_MARKUP = ({ tone = 'info' as keyof typeof toneIcons, cancel = true, field = '' } = {}) => {
  const parts = `<div class="hw-dialog-body"><p id="description">It cannot be restored.</p>${field}</div><footer class="hw-dialog-footer">${cancel ? button('Keep it', 'secondary') : ''}${button('Delete', tone === 'danger' ? 'danger' : 'primary', field ? 'submit' : 'button')}</footer>`;
  return `<dialog aria-describedby="description" aria-labelledby="title" class="hw-confirm-dialog hw-dialog" data-tone="${tone}" data-variant="notification" role="alertdialog"><header class="hw-dialog-header"><span aria-hidden="true" class="hw-dialog-icon hw-icon-background" data-size="lg" data-tone="${tone}" data-variant="featured">${icon(toneIcons[tone])}</span><h2 id="title">Delete the request?</h2></header>${field ? `<form>${parts}</form>` : parts}</dialog>`;
};
export const FIELD = '<input id="reason" name="reason" required="">';

export function confirmDialogCases(adapter: string, mount: MountConfirm, mountQuestions: MountQuestions): void {
  const mounted: { unmount(): Promise<void> }[] = []; let warnings: string[];
  const start = async (options: ConfirmCase = {}) => { const page = await mount({ cancelLabel: 'Keep it', texts: true, ...options }); mounted.push(page); return page; };
  const opened = async (options: ConfirmCase = {}) => { const page = await start(options); await page.run(() => { at('opener').focus(); at('opener').click(); }); expect(dialog().open).toBe(true); page.log.length = 0; return page; };
  beforeEach(() => { stubNativeDialog(); warnings = []; vi.spyOn(console, 'warn').mockImplementation((message: string) => { warnings.push(message); }); });
  afterEach(async () => { for (const page of mounted.splice(0)) await page.unmount(); vi.restoreAllMocks(); resetTextWarnings(); document.body.replaceChildren(); });

  describe(`${adapter} ConfirmDialog`, () => {
    it('[CONFIRM-MARKUP-01] is an alert dialog with a name, a description and an icon, and no close button in its header', async () => {
      const page = await start(); dialog().removeAttribute('id'); expect(markup(dialog())).toBe(CONFIRM_MARKUP());
      if (adapter === 'vanilla') return;
      await page.update({ tone: 'danger', cancelLabel: undefined }); expect(markup(dialog())).toBe(CONFIRM_MARKUP({ tone: 'danger', cancel: false }));
      await page.update({ tone: 'info', cancelLabel: 'Keep it', content: true }); expect(markup(dialog())).toBe(CONFIRM_MARKUP({ field: FIELD })); expect(warnings).toEqual([]);
    });
    it.each([['info', 'Delete'], ['neutral', 'Delete'], ['success', 'Delete'], ['warning', 'Delete'], ['danger', 'Keep it']] as const)('[CONFIRM-FOCUS-01] %s: the first focus goes to "%s", directly', async (tone, label) => {
      const page = await start({ tone }); at('opener').focus(); expect((await focusPath(() => page.run(() => at('opener').click()))).map(element => element.textContent)).toEqual([label]);
    });
    it('[CONFIRM-FOCUS-02] with one button that has the first focus, and what the application names wins', async () => {
      await opened({ tone: 'danger', cancelLabel: undefined }); expect(document.activeElement).toBe(confirmButton()); expect(buttons().length).toBe(1); await mounted.pop()!.unmount(); document.body.replaceChildren();
      await opened({ tone: 'danger', initialFocus: 'title' }); expect(document.activeElement!.textContent).toBe('Delete the request?');
    });
    it('[CONFIRM-CLOSE-01] Cancel and Escape close it without a confirmation, and the focus goes back; a press beside it does nothing', async () => {
      const page = await opened(); await page.run(pressBeside); expect(dialog().open).toBe(true); expect(page.log).toEqual([]);
      for (const use of [escape, () => cancelButton().click()]) {
        if (!dialog().open) await page.run(() => at('opener').click()); page.log.length = 0;
        await page.run(use); expect(dialog().open).toBe(false); expect(page.log).toEqual(['open:false']); expect(document.activeElement).toBe(at('opener'));
      }
      await page.unmount(); mounted.length = 0; document.body.replaceChildren();
      // One button: Escape says that the reader does not confirm.
      const other = await opened({ cancelLabel: undefined }); await other.run(escape); expect(dialog().open).toBe(false); expect(other.log).toEqual(['open:false']);
    });
    it('[CONFIRM-ANSWER-01] the answer is reported and closes nothing; without content there is no form, and the data is empty', async () => {
      const page = await opened(); await page.run(() => confirmButton().click()); expect(page.log).toEqual(['confirm:']); expect(dialog().open).toBe(true); expect(dialog().querySelector('form')).toBeNull();
      await page.update({ open: false }); expect(dialog().open).toBe(false); expect(document.activeElement).toBe(at('opener')); expect(page.log.filter(entry => entry.startsWith('confirm'))).toEqual(['confirm:']);
    });
    it('[CONFIRM-LOADING-01] at work the button keeps its place, its name and the focus, and nothing closes the dialog', async () => {
      const page = await opened(); confirmButton().focus(); const label = confirmButton().textContent;
      const path = await focusPath(async () => {
        await page.run(() => confirmButton().click()); await page.update({ loading: true, loadingMessage: 'Deleting the request' }); page.log.length = 0;
        expect(document.activeElement).toBe(confirmButton()); expect(['aria-busy', 'aria-disabled'].map(name => confirmButton().getAttribute(name))).toEqual(['true', 'true']); expect(confirmButton().disabled).toBe(false); expect(confirmButton().textContent).toBe(label);
        expect(cancelButton().getAttribute('aria-disabled')).toBe('true'); expect(cancelButton().disabled).toBe(false); expect(dialog().getAttribute('closedby')).toBe('none');
        await page.run(escape); await page.run(() => cancelButton().click()); await page.run(() => confirmButton().click()); await page.run(pressBeside); await page.run(() => dialog().dispatchEvent(new Event('cancel', { cancelable: true })));
        expect(dialog().open).toBe(true); expect(page.log).toEqual([]);
        await page.update({ loading: false }); expect(document.activeElement).toBe(confirmButton()); expect(['aria-busy', 'aria-disabled'].map(name => confirmButton().getAttribute(name))).toEqual([null, null]); expect(dialog().hasAttribute('closedby')).toBe(false);
      });
      expect(path).toEqual([]); await page.run(escape); expect(dialog().open).toBe(false); expect(warnings).toEqual([]);
    });
    it('[CONFIRM-LOADING-02] says once that the work has begun, inside the dialog, and asks for that text', async () => {
      const page = await opened(); await page.update({ loading: true, loadingMessage: 'Deleting the request' }); await vi.waitFor(() => expect(said()).toBe('Deleting the request'));
      const region = dialog().querySelector('[data-hw-announcer][role="status"]')!; const changes: string[] = []; const observer = new MutationObserver(() => changes.push(region.textContent!)); observer.observe(region, { childList: true, characterData: true, subtree: true });
      await page.update({ tone: 'warning' }); await new Promise(resolve => setTimeout(resolve, 300)); observer.disconnect(); expect(changes).toEqual([]);
      await page.update({ loading: false }); await page.update({ loading: true, loadingMessage: undefined }); expect(warnings).toEqual([expect.stringContaining('ConfirmDialog requires "loadingMessage" when loading is true'.replace('ConfirmDialog', adapter === 'Angular' ? 'hw-confirm-dialog' : 'ConfirmDialog'))]);
    });
    it('[CONFIRM-FORM-01] the content makes a form: the browser checks it first, then the answer carries its data', async () => {
      const page = await opened({ content: true }); const field = at<HTMLInputElement>('reason'); expect(confirmButton().type).toBe('submit'); expect(document.activeElement).toBe(confirmButton());
      await page.run(() => confirmButton().click()); expect(page.log).toEqual([]); expect(dialog().open).toBe(true);
      field.focus(); field.value = 'moved'; const enter = () => field.form!.requestSubmit();
      await page.run(enter); expect(page.log).toEqual(['confirm:reason=moved']);
      await page.update({ loading: true, loadingMessage: 'Deleting' }); expect(field.readOnly).toBe(true); expect(document.activeElement).toBe(field); await page.run(enter); expect(page.log.length).toBe(1);
      await page.update({ loading: false }); expect(field.readOnly).toBe(false); expect(field.value).toBe('moved');
    });
    if (adapter !== 'vanilla') it('[CONFIRM-TEXT-01] the texts are asked for when it opens, not before', async () => {
      const page = await start({ texts: false }); expect(warnings).toEqual([]); await page.run(() => at('opener').click()); const name = adapter === 'Angular' ? 'hw-confirm-dialog' : 'ConfirmDialog';
      expect(warnings.filter(warning => warning.includes('requires')).map(warning => /requires "(\w+)"/.exec(warning)![1]).sort()).toEqual(['confirmLabel', 'description', 'title']); expect(warnings[0]).toContain(name);
    });
  });

  describe(`${adapter} confirm()`, () => {
    const questions = async () => { const page = await mountQuestions(); mounted.push(page); at('opener').focus(); return page; };
    /** Asks, and notes the answer when it comes. */
    const ask = async (page: MountedQuestions, answers: string[], name: string, options: Partial<ConfirmOptions> = {}, index: 0 | 1 = 0) => { await page.run(() => { void page.ask(index, { ...texts, cancelLabel: 'Keep it', ...options }).then(answer => { answers.push(`${name}:${answer}`); }); }); };
    it('[CONFIRM-ASK-01] waits for the answer: true for the button, false for Cancel and Escape, and the focus goes back', async () => {
      const page = await questions(), answers: string[] = [];
      for (const [name, use] of [['confirm', () => confirmButton().click()], ['cancel', () => cancelButton().click()], ['escape', escape]] as const) {
        await ask(page, answers, name, { title: `Question ${name}` }); expect(answers).toEqual([]); expect(dialog().querySelector('h2')!.textContent).toBe(`Question ${name}`); expect(document.activeElement).toBe(confirmButton());
        await page.run(use); expect(answers.splice(0)).toEqual([`${name}:${name === 'confirm'}`]); expect(document.querySelector('dialog[open]')).toBeNull(); expect(document.activeElement).toBe(at('opener'));
      }
      await ask(page, answers, 'next', { finalFocus: () => at('other') }); await page.run(() => confirmButton().click()); expect(document.activeElement).toBe(at('other')); expect(warnings).toEqual([]);
    });
    it('[CONFIRM-ASK-02] a second question answers the first with false and opens again, so that it is read', async () => {
      const page = await questions(), answers: string[] = []; await ask(page, answers, 'first'); const show = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
      await ask(page, answers, 'second', { title: 'Delete the file?' }); expect(answers).toEqual(['first:false']); expect(show).toHaveBeenCalledTimes(1); expect(dialog().querySelector('h2')!.textContent).toBe('Delete the file?');
      await page.run(() => { void page.ask(0, { ...texts, title: 'Third' }); void page.ask(0, { ...texts, title: 'Fourth' }).then(answer => { answers.push(`fourth:${answer}`); }); }); expect(answers).toEqual(['first:false', 'second:false']); expect(dialog().querySelector('h2')!.textContent).toBe('Fourth');
      await page.run(() => confirmButton().click()); expect(answers.at(-1)).toBe('fourth:true'); expect(document.activeElement).toBe(at('opener'));
    });
    it('[CONFIRM-ASK-03] two dialogs do not answer each other, and a dialog that goes away answers with false', async () => {
      const page = await questions(), answers: string[] = []; await ask(page, answers, 'first'); await ask(page, answers, 'second', { title: 'Second' }, 1);
      const [first, second] = document.querySelectorAll('dialog'); await page.run(() => second!.querySelector<HTMLElement>('footer > button:last-child')!.click()); expect(answers).toEqual(['second:true']); expect(first!.open).toBe(true); expect(second!.open).toBe(false);
      await page.unmount(); mounted.length = 0; await Promise.resolve(); expect(answers).toEqual(['second:true', 'first:false']);
    });
    it('[CONFIRM-ASK-04] nothing but the answer reaches the application, and the texts of a question do not stay', async () => {
      const page = await questions(), answers: string[] = []; await ask(page, answers, 'danger', { title: 'Gone?', cancelLabel: 'No', confirmLabel: 'Yes, delete', ...(adapter === 'vanilla' ? {} : { tone: 'danger' }) }); expect(buttons().map(({ textContent }) => textContent)).toEqual(['No', 'Yes, delete']);
      if (adapter !== 'vanilla') expect([dialog().dataset.tone, confirmButton().dataset.variant, document.activeElement!.textContent]).toEqual(['danger', 'danger', 'No']);
      await page.run(escape); await ask(page, answers, 'plain'); expect(buttons().map(({ textContent }) => textContent)).toEqual(['Keep it', 'Delete']); expect(dialog().querySelector('h2')!.textContent).toBe(texts.title); if (adapter !== 'vanilla') expect(dialog().dataset.tone).toBe('info');
    });
  });
}
