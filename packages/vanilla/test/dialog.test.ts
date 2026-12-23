import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createDialog, createDrawer, createNavigationDrawer, type DialogOptions } from '../src/index.js';
import { at, dialogCases, type MountDialog } from '../../../tests/helpers/dialog-cases';
import { focusPath, stubNativeDialog } from '../../../tests/helpers/native-dialog';

const settled = () => new Promise(resolve => setTimeout(resolve));
const content = '<input type="file" id="file"><button id="inside">Inside</button><button id="ask" data-hw-dialog-open="inner" aria-haspopup="dialog">Ask</button><dialog id="inner" class="hw-dialog" aria-label="Sure?"><button data-hw-dialog-close>No</button></dialog>';
const page = (navigation = false) => `<button id="opener" data-hw-dialog-open="files" aria-haspopup="dialog">Open</button><dialog id="files" class="hw-dialog" aria-labelledby="title" aria-describedby="description">
  <header class="hw-dialog-header"><h2 id="title">Files</h2><button class="hw-button" type="button" aria-label="Close" data-hw-dialog-close><span class="hw-icon" data-icon="cancel-01"></span></button></header>
  <form><div class="hw-dialog-body"><p id="description">Add the files.</p>${navigation ? '<nav class="hw-navigation-drawer-nav" aria-label="Main"></nav>' : content}</div><footer class="hw-dialog-footer">${navigation ? content : ''}<button type="button" id="done">Done</button></footer></form></dialog><button id="next">Next</button>`;

const mount: MountDialog = async (kind, { refuse, title: _title, description: _description, content: _content, showCloseButton: _showCloseButton, open, ...options }) => {
  const container = document.createElement('div'); container.innerHTML = page(kind === 'NavigationDrawer'); document.body.append(container); const log: string[] = []; let refused = refuse;
  const dialog = at<HTMLDialogElement>('files'), given: DialogOptions = {
    ...options, onOpenChange: value => log.push(`open:${value}`), onOpenChangeComplete: value => log.push(`complete:${value}`),
    onCloseRequest(request) { log.push(`request:${request.reason}`); if (refused) request.preventDefault(); },
  };
  const controller = kind === 'NavigationDrawer' ? createNavigationDrawer(dialog, given) : (kind === 'Dialog' ? createDialog : createDrawer)(dialog, given);
  const inner = createDialog(at<HTMLDialogElement>('inner'), { onOpenChange: value => log.push(`inner:${value}`) });
  at('done').addEventListener('click', () => controller.close());
  if (open) controller.show();
  const run = async (action: () => unknown) => { action(); await settled(); };
  return { log, run, update: next => run(() => { if (next.refuse !== undefined) refused = next.refuse; if (next.open === true) controller.show(); if (next.open === false) controller.close(); }), unmount: async () => { inner.destroy(); controller.destroy(); container.remove(); } };
};
dialogCases('vanilla', ['Dialog', 'Drawer', 'NavigationDrawer'], mount);

beforeEach(stubNativeDialog);
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
const make = (attributes: string, options?: DialogOptions) => { document.body.innerHTML = page().replace('id="files"', `id="files" ${attributes}`); const dialog = at<HTMLDialogElement>('files'); return { dialog, controller: createDialog(dialog, options) }; };

it('[DIALOG-REQUEST-03] hw:change asks before the option does, and preventing the event refuses the request', () => {
  const log: string[] = []; let refuse = true;
  const { dialog, controller } = make('', { onCloseRequest: request => log.push(`option:${request.reason}:${request.defaultPrevented}`), onOpenChange: open => log.push(`open:${open}`) });
  dialog.addEventListener('hw:change', event => { const { closeRequest } = (event as CustomEvent).detail; if (closeRequest) { log.push(`event:${event.cancelable}`); if (refuse) event.preventDefault(); } else expect(event.cancelable).toBe(false); });
  controller.show(); at('files').querySelector<HTMLElement>('[data-hw-dialog-close]')!.click(); expect(dialog.open).toBe(true); expect(log).toEqual(['open:true', 'event:true', 'option:close-button:true']);
  refuse = false; at('files').querySelector<HTMLElement>('[data-hw-dialog-close]')!.click(); expect(dialog.open).toBe(false); expect(log.slice(3)).toEqual(['event:true', 'option:close-button:false', 'open:false']); controller.destroy();
});
it('[DIALOG-DATA-01] the attributes of the markup are the options that no script gives', async () => {
  const { dialog, controller } = make('data-hw-close-on-escape="false" data-hw-close-on-backdrop="false" data-hw-initial-focus="#inside" data-hw-final-focus="#next"');
  const escape = () => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true }));
  expect(dialog.getAttribute('closedby')).toBe('none'); expect(await focusPath(() => controller.show(at('opener')))).toEqual([at('inside')]); escape(); expect(dialog.open).toBe(true);
  controller.close(); expect(document.activeElement).toBe(at('next')); controller.destroy(); expect(dialog.hasAttribute('closedby')).toBe(false);
  const other = make('data-hw-close-on-escape="false" data-hw-initial-focus="title"', { closeOnEscape: true }); other.controller.show(at('opener')); expect(document.activeElement).toBe(at('title')); escape(); expect(other.dialog.open).toBe(false); other.controller.destroy();
});
it('[DIALOG-NEST-03] a dialog inside a closed one opens and reports with that one, unless it was closed before', async () => {
  const { controller } = make(''), log: string[] = [], inner = createDialog(at<HTMLDialogElement>('inner'), { onOpenChange: open => log.push(`open:${open}`), onOpenChangeComplete: open => log.push(`complete:${open}`) });
  inner.show(); expect(inner.open).toBe(false); controller.show(); await settled(); expect(inner.open).toBe(true); expect(log.splice(0)).toEqual(['open:true', 'complete:true']);
  inner.close(); controller.close(); await settled(); log.length = 0; inner.show(); inner.close(); controller.show(); await settled(); expect(inner.open).toBe(false); expect(log).toEqual([]); inner.destroy(); controller.destroy();
});
it('[DIALOG-VALUE-01] the value of the closing button is the value that the dialog returns, also inside a form', () => {
  const { dialog, controller } = make(''); const submitted = vi.fn((event: Event) => event.preventDefault()); dialog.querySelector('form')!.addEventListener('submit', submitted);
  at('done').insertAdjacentHTML('afterend', '<button id="save" data-hw-dialog-close="saved">Save</button>'); controller.show(); at('save').click();
  expect(dialog.open).toBe(false); expect(dialog.returnValue).toBe('saved'); expect(submitted).not.toHaveBeenCalled(); controller.destroy();
});
