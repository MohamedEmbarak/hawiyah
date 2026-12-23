import { act, useReducer, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { Dialog, DialogBody, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle, Drawer, DrawerRoot, NavigationDrawer } from './src/index.js';
import type { DialogProps, DialogRootProps } from './src/index.js';
import { dialogCases, expectServerLook, type DialogOptions, type MountDialog } from '../../tests/helpers/dialog-cases';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const settled = () => new Promise(resolve => setTimeout(resolve));

const mount: MountDialog = async (kind, first) => {
  const container = document.createElement('div'); document.body.append(container); const root = createRoot(container), log: string[] = [];
  let options: DialogOptions = first; let render!: () => void; let change!: (open: boolean) => void;
  function Application() {
    const [open, setOpen] = useState(first.open ?? false); [, render] = useReducer((count: number) => count + 1, 0); change = setOpen;
    const { open: _open, refuse, hold, title = true, description = true, content = true, showCloseButton = true, look: { icon, ...look } = {}, ...rest } = options;
    const given = { ...rest, ...look, open, trigger: <button id="opener">Open</button>, onOpenChange(value: boolean) { log.push(`open:${value}`); if (!hold) setOpen(value); }, onOpenChangeComplete(value: boolean) { log.push(`complete:${value}`); },
      onCloseRequest(request: { reason: string; preventDefault(): void }) { log.push(`request:${request.reason}`); if (refuse) request.preventDefault(); } };
    const body = content && <><input type="file" id="file" /><button id="inside">Inside</button><Dialog title="Sure?" closeLabel="No" trigger={<button id="ask">Ask</button>} onOpenChange={value => log.push(`inner:${value}`)} /></>;
    const done = content ? ({ close }: { close: () => void }) => <button id="done" onClick={close}>Done</button> : undefined;
    const packaged = { ...given, title: 'Files', description: description ? 'Add the files.' : undefined, ...(showCloseButton ? { closeLabel: 'Close' } : { showCloseButton }) };
    // Each kind takes its own part of the look, and the cases give no other.
    if (kind === 'NavigationDrawer') return <NavigationDrawer {...packaged as Pick<DialogProps, 'title'>} navigationLabel="Main" items={[]} footer={context => <>{body}{done?.(context)}</>} />;
    if (kind === 'Dialog' || kind === 'Drawer') { const Component = (kind === 'Dialog' ? Dialog : Drawer) as typeof Dialog; return <Component {...packaged as DialogProps} icon={icon} footer={done}>{body}</Component>; }
    const Root = (kind === 'DialogRoot' ? DialogRoot : DrawerRoot) as typeof DialogRoot;
    return <Root {...given as DialogRootProps}>{context => <>
      <DialogHeader icon={icon}>{title && <DialogTitle>Files</DialogTitle>}<DialogClose label="Close" /></DialogHeader>
      <DialogBody>{description && <DialogDescription>Add the files.</DialogDescription>}{body}</DialogBody>
      {done && <DialogFooter>{done(context)}</DialogFooter>}
    </>}</Root>;
  }
  await act(() => root.render(<><Application /><button id="next">Next</button></>));
  const run = (action: () => unknown) => act(async () => { action(); await settled(); });
  return { log, run, update: next => run(() => { options = { ...options, ...next }; if (next.open !== undefined) change(next.open); render(); }), unmount: async () => { await act(() => root.unmount()); container.remove(); } };
};
dialogCases('React', ['Dialog', 'Drawer', 'NavigationDrawer', 'DialogRoot', 'DrawerRoot'], mount);

it('[DIALOG-PARTS-02] a part outside a dialog says where it belongs', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  for (const [name, part] of Object.entries({ DialogHeader: <DialogHeader />, DialogTitle: <DialogTitle />, DialogDescription: <DialogDescription />, DialogBody: <DialogBody />, DialogFooter: <DialogFooter />, DialogClose: <DialogClose label="Close" /> })) {
    const root = createRoot(document.createElement('div')); expect(() => act(() => root.render(part))).toThrow(`Hawiyah: ${name} has to stand inside DialogRoot or DrawerRoot.`);
  }
});
it('[DIALOG-REF-01] a ref is filled once, however often the dialog renders, and what it returns runs at the end', async () => {
  const root = createRoot(document.createElement('div')), log: string[] = [];
  const note = (name: string) => (node: Element | null) => { log.push(`${name}:${node?.localName}`); return () => { log.push(`${name}:end`); }; };
  const [packaged, native, header, title] = [note('packaged'), note('root'), note('header'), note('title')];
  const page = (text: string) => <><DialogRoot ref={native}><DialogHeader ref={header}><DialogTitle ref={title}>{text}</DialogTitle></DialogHeader></DialogRoot><Dialog ref={packaged} title={text} closeLabel="Close" /></>;
  await act(() => root.render(page('Files'))); await act(() => root.render(page('Photos'))); expect(log.splice(0)).toEqual(['title:h2', 'header:header', 'root:dialog', 'packaged:dialog']);
  await act(() => root.unmount()); expect(log.sort()).toEqual(['header:end', 'packaged:end', 'root:end', 'title:end']);
});
it('[DIALOG-SERVER-01] the page of the server has the look', () => {
  expectServerLook(renderToString(<><Dialog title="Files" closeLabel="Close" defaultOpen size="lg" placement="top" narrowLayout="sheet" /><DrawerRoot aria-label="Filters" side="bottom" size="full" surface="muted" /></>));
});
it('[DIALOG-REQUEST-03] the own handlers of the native events run first, and can keep the dialog open', async () => {
  const container = document.createElement('div'); document.body.append(container); const root = createRoot(container), log: string[] = []; let refuse = true;
  await act(() => root.render(<Dialog title="Files" closeLabel="Close" defaultOpen onCancel={event => { log.push('cancel'); if (refuse) event.preventDefault(); }} onClose={() => log.push('close')} onOpenChange={open => log.push(`open:${open}`)} />));
  const dialog = container.querySelector('dialog')!, escape = () => act(() => { dialog.querySelector('button')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true })); });
  await escape(); expect(dialog.open).toBe(true); expect(log).toEqual(['cancel']);
  refuse = false; await escape(); expect(dialog.open).toBe(false); expect(log.slice(1)).toEqual(['cancel', 'open:false', 'close']); await act(() => root.unmount()); container.remove();
});
