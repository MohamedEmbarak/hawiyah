import '@angular/compiler';
import './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { beforeAll, expect, it, vi } from 'vitest';
import { overlayContentCases, popoverMotionCases, type MountOverlay, type OverlayKind } from '../../../tests/helpers/overlay-content-cases';
import { stubNativeDialog } from '../../../tests/helpers/native-dialog';
import { page } from './fixtures/page';

beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
const settled = () => new Promise(resolve => setTimeout(resolve));

const bound = `[mount]="mount ?? 'all'" [open]="open" (openChange)="open = $event; log.push('open:' + $event)" (openChangeCompleted)="log.push('complete:' + $event)"`;
const packaged = `title="Files" description="Add the files." closeLabel="Close" ${bound}`;
const content = '<input id="field" autofocus><button type="button" id="done" (click)="close()">Done</button>';
const parts = `<header hwDialogHeader><h2 hwDialogTitle>Files</h2></header><div hwDialogBody><p hwDialogDescription>Add the files.</p>${content}</div>`;
const opener = '<button type="button" id="opener" [hwDialogTrigger]="part">Open</button>';
const templates: Record<OverlayKind, string> = {
  Dialog: `${opener}<hw-dialog #part ${packaged}><ng-template hwDialogContent let-close="close">${content}</ng-template></hw-dialog>`,
  Drawer: `${opener}<hw-drawer #part ${packaged}><ng-template hwDrawerContent let-close="close">${content}</ng-template></hw-drawer>`,
  DialogRoot: `${opener}<dialog hwDialogRoot #part="hwDialogRoot" ${bound}><ng-template hwDialogContent let-close="close">${parts}</ng-template></dialog>`,
  DrawerRoot: `${opener}<dialog hwDrawerRoot #part="hwDrawerRoot" ${bound}><ng-template hwDrawerContent let-close="close">${parts}</ng-template></dialog>`,
  Popover: `<hw-popover label="Files" ${bound}><button type="button" id="opener" hwPopoverTrigger>Open</button><ng-template hwPopoverContent let-close="close">${content}</ng-template></hw-popover>`,
};
const mount: MountOverlay = async (kind, { mount, defaultOpen = false }) => {
  const log: string[] = [], view = page(templates[kind], { mount, open: defaultOpen, log });
  const run = async (action: () => unknown) => { action(); view.update(); await settled(); view.update(); };
  await settled();
  return { log, run, unmount: async () => { view.fixture.destroy(); TestBed.resetTestingModule(); } };
};
overlayContentCases('Angular', mount);
popoverMotionCases('Angular', mount);

it('[OVERLAY-CONTENT-06] content that Angular renders from the start anyway is named in development, once and with the way to do it', () => {
  stubNativeDialog(); const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); document.body.replaceChildren();
  for (const template of ['<hw-dialog title="Files" closeLabel="Close" mount="visited" open><p>Text</p></hw-dialog>', '<hw-popover label="Files" triggerLabel="Files" mount="active" open><p>Text</p></hw-popover>']) {
    const { root, fixture } = page(template); expect(root.querySelector('p')!.textContent).toBe('Text'); fixture.destroy(); TestBed.resetTestingModule();
  }
  expect(warn.mock.calls.map(([message]) => /"mount" of ([\w-]+) works on a template/.exec(message as string)?.[1])).toEqual(['hw-dialog', 'hw-popover']); vi.restoreAllMocks();
});
