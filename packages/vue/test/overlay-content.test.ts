// @vitest-environment jsdom
import { createApp, createSSRApp, h, nextTick } from 'vue';
import type { Component } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { expect, it, vi } from 'vitest';
import { Dialog, DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle, Drawer, DrawerRoot, Popover } from '../src/index';
import { stubNativeDialog } from '../../../tests/helpers/native-dialog';
import { overlayContentCases, popoverMotionCases, type MountOverlay } from '../../../tests/helpers/overlay-content-cases';

const settled = async () => { await nextTick(); await new Promise(resolve => setTimeout(resolve)); await nextTick(); };
type Close = { close: () => void };

const mount: MountOverlay = async (kind, options) => {
  const container = document.createElement('div'); document.body.append(container); const log: string[] = [];
  const given = { ...options, 'onUpdate:open': (open: boolean) => { log.push(`open:${open}`); }, onOpenChangeComplete: (open: boolean) => { log.push(`complete:${open}`); } };
  const trigger = ({ attrs }: { attrs: object }) => h('button', { id: 'opener', ...attrs }, 'Open'), field = () => h('input', { id: 'field', autofocus: true }), done = ({ close }: Close) => h('button', { id: 'done', onClick: close }, 'Done');
  const app = createApp({ render: () => kind === 'Popover' ? h(Popover, { ...given, label: 'Files' }, { trigger, default: (context: Close) => [field(), done(context)] })
    : kind === 'Dialog' || kind === 'Drawer' ? h((kind === 'Dialog' ? Dialog : Drawer) as Component, { ...given, title: 'Files', description: 'Add the files.', closeLabel: 'Close' }, { trigger, default: field, footer: done })
    : h((kind === 'DialogRoot' ? DialogRoot : DrawerRoot) as Component, given, { trigger, default: (context: Close) => [h(DialogHeader, () => h(DialogTitle, () => 'Files')), h(DialogBody, () => [h(DialogDescription, () => 'Add the files.'), field()]), h(DialogFooter, () => done(context))] }) });
  app.mount(container); await settled();
  return { log, run: async action => { action(); await settled(); }, unmount: async () => { app.unmount(); container.remove(); } };
};
overlayContentCases('Vue', mount);
popoverMotionCases('Vue', mount);

it('[OVERLAY-CONTENT-08] the server renders the content of an open overlay only, and the browser takes it over without a difference', async () => {
  stubNativeDialog(); const container = document.createElement('div'); document.body.append(container); const messages = [vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')].map(spy => spy.mockImplementation(() => {}));
  const field = { default: () => h('input') }, page = { render: () => ([false, true] as const).flatMap(defaultOpen => (['visited', 'active'] as const).map(mount => h('section', [
    h(Dialog, { title: 'Files', closeLabel: 'Close', mount, defaultOpen }, { ...field, footer: () => h('button', 'Done') }), h(DrawerRoot, { 'aria-label': 'Filters', mount, defaultOpen }, field), h(Popover, { label: 'Notes', triggerLabel: 'Notes', mount, defaultOpen }, field),
  ]))) };
  container.innerHTML = await renderToString(createSSRApp(page)); const fields = () => [...container.querySelectorAll('section')].map(section => section.querySelectorAll('input').length); expect(fields()).toEqual([0, 0, 3, 3]); const nodes = [...container.querySelectorAll('*')];
  const app = createSSRApp(page); app.mount(container); await settled(); for (const said of messages) expect(said).not.toHaveBeenCalled(); expect(fields()).toEqual([0, 0, 3, 3]); expect([...container.querySelectorAll('*')]).toEqual(nodes);
  app.unmount(); container.remove(); vi.restoreAllMocks();
});
