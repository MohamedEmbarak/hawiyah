import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import type { CloseRequest } from '@hawiyah/angular';
import { dialogCases, type DialogKind, type DialogOptions, type MountDialog } from '../../../tests/helpers/dialog-cases';
import { stubNativeDialog } from '../../../tests/helpers/native-dialog';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
const settled = () => new Promise(resolve => setTimeout(resolve));
const escape = (target: EventTarget) => target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true }));

const bound = `[open]="open" [closeOnEscape]="closeOnEscape" [closeOnBackdrop]="closeOnBackdrop" [initialFocus]="initialFocus" [finalFocus]="finalFocus" (openChange)="open = $event; log.push('open:' + $event)" (closeRequest)="asked($event)" (openChangeCompleted)="log.push('complete:' + $event)"`;
const shared = '[size]="look.size" [tone]="look.tone" [narrowLayout]="look.narrowLayout"';
const looks = { dialog: `${shared} [variant]="look.variant" [placement]="look.placement"`, drawer: `${shared} [side]="look.side ?? 'end'" [surface]="look.surface"` };
const packaged = `title="Files" [description]="description ? 'Add the files.' : ''" [showCloseButton]="showCloseButton" [closeLabel]="showCloseButton ? 'Close' : ''" ${bound}`;
const content = '<input type="file" id="file"><button type="button" id="inside">Inside</button><button type="button" id="ask" [hwDialogTrigger]="inner">Ask</button><hw-dialog #inner title="Sure?" closeLabel="No" (openChange)="log.push(\'inner:\' + $event)" />';
const done = '<button type="button" id="done" (click)="part.close()">Done</button>';
const parts = `<header hwDialogHeader [icon]="look.icon">@if (title) {<h2 hwDialogTitle>Files</h2>}<button hwDialogClose label="Close"></button></header><div hwDialogBody>@if (description) {<p hwDialogDescription>Add the files.</p>}@if (content) {${content}}</div>@if (content) {<footer hwDialogFooter>${done}</footer>}`;
const templates: Record<DialogKind, string> = {
  Dialog: `<hw-dialog #part ${packaged} ${looks.dialog} [icon]="look.icon">@if (content) {${content}}@if (content) {<div hwDialogFooter>${done}</div>}</hw-dialog>`,
  Drawer: `<hw-drawer #part ${packaged} ${looks.drawer} [icon]="look.icon">@if (content) {${content}}@if (content) {<div hwDrawerFooter>${done}</div>}</hw-drawer>`,
  NavigationDrawer: `<hw-navigation-drawer #part navigationLabel="Main" [items]="[]" ${packaged} [surface]="look.surface"><div hwNavigationDrawerFooter>${content}${done}</div></hw-navigation-drawer>`,
  DialogRoot: `<dialog hwDialogRoot #part="hwDialogRoot" ${bound} ${looks.dialog}>${parts}</dialog>`,
  DrawerRoot: `<dialog hwDrawerRoot #part="hwDrawerRoot" ${bound} ${looks.drawer}>${parts}</dialog>`,
};
const mount: MountDialog = async (kind, first) => {
  const log: string[] = [];
  const state = {
    open: false, refuse: false, title: true, description: true, content: true, showCloseButton: true, closeOnEscape: true, closeOnBackdrop: true, initialFocus: undefined, finalFocus: undefined, look: {}, ...first, log,
    asked(request: CloseRequest) { log.push(`request:${request.reason}`); if (view.state.refuse) request.preventDefault(); },
  };
  const view = page(`<button type="button" id="opener" [hwDialogTrigger]="part">Open</button>${templates[kind]}<button type="button" id="next">Next</button>`, state as typeof state & DialogOptions);
  const run = async (action: () => unknown) => { action(); view.fixture.detectChanges(); await settled(); view.fixture.detectChanges(); };
  await settled();
  return { log, run, update: next => run(() => view.update(next as Partial<typeof state>)), unmount: async () => { view.fixture.destroy(); TestBed.resetTestingModule(); } };
};
dialogCases('Angular', ['Dialog', 'Drawer', 'NavigationDrawer', 'DialogRoot', 'DrawerRoot'], mount);

beforeEach(stubNativeDialog);
afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); document.body.replaceChildren(); });

it('[DIALOG-PARTS-02] a part that belongs to a dialog says so outside of one; the others are only marks', () => {
  for (const [name, part] of Object.entries({ hwDialogHeader: '<header hwDialogHeader></header>', hwDialogTitle: '<h2 hwDialogTitle></h2>', hwDialogDescription: '<p hwDialogDescription></p>', hwDialogClose: '<button hwDialogClose label="Close"></button>' })) {
    expect(() => page(part), name).toThrow(`Hawiyah: ${name} has to stand inside dialog[hwDialogRoot] or dialog[hwDrawerRoot].`); TestBed.resetTestingModule();
  }
  const { root } = page('<div hwDialogBody></div><footer hwDialogFooter></footer>');
  expect([...root.children].map(part => part.className)).toEqual(['hw-dialog-body', 'hw-dialog-footer']);
});
it('[DIALOG-PARTS-03] a name of the application on the dialog stays, and the id of a part can be its own', () => {
  const { root, update } = page('<dialog hwDialogRoot aria-labelledby="own"><h2 hwDialogTitle id="title">Files</h2></dialog><dialog hwDialogRoot [attr.aria-labelledby]="name"><h2 hwDialogTitle [id]="id">Files</h2></dialog>', { name: 'bound' as string | null, id: 'first' });
  const [authored, given] = [...root.querySelectorAll('dialog')]; const names = () => [authored!, given!].map(dialog => dialog.getAttribute('aria-labelledby'));
  expect(names()).toEqual(['own', 'bound']); update({ name: null }); expect(names()).toEqual(['own', 'first']); update({ id: 'second' }); expect(names()).toEqual(['own', 'second']); expect(root.querySelector('#second')!.textContent).toBe('Files');
});
it('[DIALOG-CLOSE-01] hwDialogClose is a button of the library: its look follows its content, and it works together with hwButton', () => {
  const { root } = page('<dialog hwDialogRoot aria-label="Files"><button hwDialogClose label="Close"></button><button hwDialogClose>Cancel</button><button hwDialogClose variant="danger" size="lg" disabled>Discard</button><button hwButton hwDialogClose>Later</button></dialog>');
  const look = (button: Element) => ['class', 'type', 'data-variant', 'data-size', 'aria-label', 'disabled'].map(name => button.getAttribute(name));
  expect([...root.querySelectorAll('button')].map(look)).toEqual([['hw-button', 'button', 'ghost', 'md', 'Close', null], ['hw-button', 'button', 'secondary', 'md', null, null], ['hw-button', 'button', 'danger', 'lg', null, ''], ['hw-button', 'button', 'secondary', 'md', null, null]]);
  expect([...root.querySelectorAll('button')].map(button => button.querySelectorAll('.hw-icon').length)).toEqual([1, 0, 0, 0]);
});
it('[DIALOG-REQUEST-03] the own listeners of the native events run first, and can keep the dialog open', () => {
  const { root, state } = page(`<dialog hwDialogRoot aria-label="Files" open (cancel)="log.push('cancel'); refuse ? $event.preventDefault() : null" (close)="log.push('close')" (openChange)="log.push('open:' + $event)"><button type="button">Inside</button></dialog>`, { log: [] as string[], refuse: true });
  const dialog = root.querySelector('dialog')!; expect(dialog.open).toBe(true);
  escape(dialog.querySelector('button')!); expect(dialog.open).toBe(true); expect(state.log).toEqual(['cancel']);
  state.refuse = false; escape(dialog.querySelector('button')!); expect(dialog.open).toBe(false); expect(state.log.slice(1)).toEqual(['cancel', 'close', 'open:false']);
});
it('[DIALOG-OPEN-01] a dialog that is rendered open before it stands in the page opens when it does', () => {
  const { root, update } = page('<section><hw-dialog title="Files" closeLabel="Close" [open]="open" /></section>', { open: false });
  const section = root.querySelector('section')!, dialog = root.querySelector('dialog')!; section.remove(); update({ open: true }); expect(dialog.open).toBe(false);
  root.append(section); update(); expect(dialog.open).toBe(true);
});
