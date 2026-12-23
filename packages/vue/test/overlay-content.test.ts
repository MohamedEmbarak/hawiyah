import { createApp, h, nextTick } from 'vue';
import type { Component } from 'vue';
import { Dialog, DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle, Drawer, DrawerRoot, Popover } from '../src/index';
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
