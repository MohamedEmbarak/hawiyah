import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { beforeAll, expect, it } from 'vitest';
import { HwConfirmDialogComponent } from '@hawiyah/angular';
import { confirmDialogCases, fieldsOf, texts, type ConfirmCase, type MountConfirm, type MountQuestions } from '../../../tests/helpers/confirm-dialog-cases';
import { stubLateNativeDialog, stubNativeDialog } from '../../../tests/helpers/native-dialog';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
const runner = (fixture: ReturnType<typeof page>['fixture']) => async (action: () => unknown) => { action(); fixture.detectChanges(); await new Promise(resolve => setTimeout(resolve)); fixture.detectChanges(); };
const end = (fixture: ReturnType<typeof page>['fixture']) => async () => { fixture.destroy(); TestBed.resetTestingModule(); };

const mount: MountConfirm = async first => {
  const log: string[] = [];
  const view = page(`<button type="button" id="opener" (click)="open = true">Open</button><button type="button" id="next">Next</button>
    <hw-confirm-dialog [title]="texts === false ? '' : given.title" [description]="texts === false ? '' : given.description" [confirmLabel]="texts === false ? '' : given.confirmLabel" [cancelLabel]="cancelLabel ?? ''" [tone]="tone ?? 'info'" [initialFocus]="initialFocus"
      [loading]="loading" [loadingMessage]="loadingMessage ?? ''" [open]="open" (openChange)="open = $event; log.push('open:' + $event)" (confirmed)="log.push('confirm:' + fieldsOf($event))">@if (content) {<ng-template hwConfirmDialogContent><input id="reason" name="reason" required></ng-template>}</hw-confirm-dialog>`,
  { open: false, loading: false, tone: undefined, cancelLabel: undefined, loadingMessage: undefined, initialFocus: undefined, content: false, ...first, given: texts, log, fieldsOf } as ConfirmCase & { given: typeof texts; log: string[]; fieldsOf: typeof fieldsOf });
  const run = runner(view.fixture); return { log, run, unmount: end(view.fixture), update: next => run(() => view.update(next)) };
};
const mountQuestions: MountQuestions = async () => {
  const view = page('<button type="button" id="opener">Open</button><button type="button" id="other">Other</button><hw-confirm-dialog /><hw-confirm-dialog />');
  const dialogs = view.fixture.debugElement.queryAll(By.directive(HwConfirmDialogComponent)).map(({ componentInstance }) => componentInstance as HwConfirmDialogComponent);
  return { run: runner(view.fixture), unmount: end(view.fixture), ask: (index, options) => dialogs[index]!.confirm(options) };
};
confirmDialogCases('Angular', mount, mountQuestions);

it('[CONFIRM-ASK-06] the native close event of one question comes before the next one is rendered, and does not take it away', async () => {
  stubLateNativeDialog(); const view = page('<hw-confirm-dialog (openChange)="log.push($event)" />', { log: [] as boolean[] }), dialog = view.root.querySelector('dialog')!, answers: string[] = [];
  const { confirm } = { confirm: (title: string) => { void component.confirm({ ...texts, title }).then(answer => answers.push(`${title}:${answer}`)); } }, component = view.fixture.debugElement.query(By.directive(HwConfirmDialogComponent)).componentInstance as HwConfirmDialogComponent;
  confirm('First'); view.update(); expect(dialog.open).toBe(true); confirm('Second'); await new Promise(resolve => setTimeout(resolve, 10)); view.update();
  expect(dialog.open).toBe(true); expect(view.root.querySelector('h2')!.textContent).toBe('Second'); expect(answers).toEqual(['First:false']); expect(view.state.log).toEqual([true, false, true]);
  dialog.querySelector<HTMLElement>('footer > button:last-child')!.click(); await new Promise(resolve => setTimeout(resolve, 10)); expect(answers).toEqual(['First:false', 'Second:true']); expect(view.state.log).toEqual([true, false, true, false]);
  view.fixture.destroy(); TestBed.resetTestingModule(); document.body.replaceChildren();
});
it('[CONFIRM-ASK-05] a question keeps its texts beside a state that is bound in both directions, and the inputs come back with the next opening', async () => {
  stubNativeDialog(); const view = page('<hw-confirm-dialog title="Send?" description="It goes out now." confirmLabel="Send" [(open)]="open" />', { open: false }), run = runner(view.fixture);
  const title = () => view.root.querySelector('h2')!.textContent, component = view.fixture.debugElement.query(By.directive(HwConfirmDialogComponent)).componentInstance as HwConfirmDialogComponent; let answer: boolean | undefined;
  await run(() => { void component.confirm(texts).then(value => { answer = value; }); }); expect(view.state.open).toBe(true); expect(title()).toBe(texts.title); await run(() => view.update()); expect(title()).toBe(texts.title);
  await run(() => view.update({ open: false })); expect(answer).toBe(false); await run(() => view.update({ open: true })); expect(title()).toBe('Send?'); await run(() => view.update({ open: false })); TestBed.resetTestingModule(); document.body.replaceChildren();
});
