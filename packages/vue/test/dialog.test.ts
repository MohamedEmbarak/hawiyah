import { createApp, createSSRApp, defineComponent, h, nextTick, reactive } from 'vue';
import type { Component } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { expect, it, vi } from 'vitest';
import { Dialog, DialogBody, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle, Drawer, DrawerRoot, NavigationDrawer } from '../src/index';
import { dialogCases, expectServerLook, type DialogOptions, type MountDialog } from '../../../tests/helpers/dialog-cases';

const settled = async () => { await nextTick(); await new Promise(resolve => setTimeout(resolve)); await nextTick(); };
type Close = { close: () => void };

const mount: MountDialog = async (kind, first) => {
  const container = document.createElement('div'); document.body.append(container); const log: string[] = [];
  const state = reactive({ open: first.open ?? false, options: first as DialogOptions });
  const app = createApp({ render() {
    const { open: _open, refuse, hold, title = true, description = true, content = true, showCloseButton = true, look: { icon, ...look } = {}, ...rest } = state.options;
    const given = { ...rest, ...look, open: state.open, 'onUpdate:open': (value: boolean) => { log.push(`open:${value}`); if (!hold) state.open = value; }, onOpenChangeComplete: (value: boolean) => { log.push(`complete:${value}`); },
      onCloseRequest: (request: { reason: string; preventDefault(): void }) => { log.push(`request:${request.reason}`); if (refuse) request.preventDefault(); } };
    const trigger = ({ attrs }: { attrs: object }) => h('button', { id: 'opener', ...attrs }, 'Open');
    const body = () => content ? [h('input', { type: 'file', id: 'file' }), h('button', { id: 'inside' }, 'Inside'), h(Dialog, { title: 'Sure?', closeLabel: 'No', 'onUpdate:open': (value: boolean) => { log.push(`inner:${value}`); } }, { trigger: ({ attrs }: { attrs: object }) => h('button', { id: 'ask', ...attrs }, 'Ask') })] : [];
    const done = ({ close }: Close) => h('button', { id: 'done', onClick: close }, 'Done');
    const packaged = { ...given, title: 'Files', description: description ? 'Add the files.' : undefined, ...(showCloseButton ? { closeLabel: 'Close' } : { showCloseButton }) };
    const footer = content ? { footer: (context: Close) => kind === 'NavigationDrawer' ? [...body(), done(context)] : done(context) } : {};
    const parts = (context: Close) => [
      h(DialogHeader, { icon }, () => [title && h(DialogTitle, () => 'Files'), h(DialogClose, { label: 'Close' })]),
      h(DialogBody, () => [description && h(DialogDescription, () => 'Add the files.'), ...body()]),
      content && h(DialogFooter, () => done(context)),
    ];
    const dialog = kind === 'NavigationDrawer' ? h(NavigationDrawer, { ...packaged, navigationLabel: 'Main', items: [] }, { trigger, ...footer })
      : kind === 'Dialog' || kind === 'Drawer' ? h((kind === 'Dialog' ? Dialog : Drawer) as Component, { ...packaged, icon }, { trigger, default: body, ...footer }) : h((kind === 'DialogRoot' ? DialogRoot : DrawerRoot) as Component, given, { trigger, default: parts });
    return [dialog, h('button', { id: 'next' }, 'Next')];
  } });
  app.mount(container); await settled();
  const run = async (action: () => unknown) => { action(); await settled(); };
  return { log, run, update: next => run(() => { Object.assign(state.options, next); if (next.open !== undefined) state.open = next.open; }), unmount: async () => { app.unmount(); container.remove(); } };
};
dialogCases('Vue', ['Dialog', 'Drawer', 'NavigationDrawer', 'DialogRoot', 'DrawerRoot'], mount);

it('[DIALOG-PARTS-02] a part outside a dialog says where it belongs', () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  for (const [name, part] of Object.entries({ DialogHeader, DialogTitle, DialogDescription, DialogBody, DialogFooter, DialogClose })) {
    const app = createApp(part as Component); app.config.errorHandler = undefined;
    expect(() => app.mount(document.createElement('div')), name).toThrow(`Hawiyah: ${name} has to stand inside DialogRoot or DrawerRoot.`);
  }
});
it('[DIALOG-SERVER-01] the page of the server has the look', async () => {
  expectServerLook(await renderToString(createSSRApp({ render: () => [h(Dialog, { title: 'Files', closeLabel: 'Close', defaultOpen: true, size: 'lg', placement: 'top', narrowLayout: 'sheet' }), h(DrawerRoot, { 'aria-label': 'Filters', side: 'bottom', size: 'full', surface: 'muted' })] })));
});
it('[DIALOG-REQUEST-03] the own listeners of the native events run first, and can keep the dialog open', async () => {
  const container = document.createElement('div'); document.body.append(container); const log: string[] = []; let refuse = true;
  const app = createApp(defineComponent(() => () => h(Dialog, { title: 'Files', closeLabel: 'Close', defaultOpen: true, onCancel: (event: Event) => { log.push('cancel'); if (refuse) event.preventDefault(); }, onClose: () => { log.push('close'); }, 'onUpdate:open': (open: boolean) => { log.push(`open:${open}`); } }))); app.mount(container); await settled();
  const dialog = container.querySelector('dialog')!, escape = async () => { dialog.querySelector('button')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true })); await settled(); };
  await escape(); expect(dialog.open).toBe(true); expect(log).toEqual(['cancel']);
  refuse = false; await escape(); expect(dialog.open).toBe(false); expect(log.slice(1)).toEqual(['cancel', 'open:false', 'close']); app.unmount(); container.remove();
});
