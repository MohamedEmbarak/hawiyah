import { act, StrictMode, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { Dialog, DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle, Drawer, DrawerRoot, Popover } from './src/index.js';
import { focusPath, stubNativeDialog } from '../../tests/helpers/native-dialog';
import { overlayContentCases, popoverMotionCases, type MountOverlay } from '../../tests/helpers/overlay-content-cases';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const settled = () => new Promise(resolve => setTimeout(resolve));

const mount: MountOverlay = async (kind, options) => {
  const container = document.createElement('div'); document.body.append(container); const root = createRoot(container), log: string[] = [];
  const given = { ...options, trigger: <button id="opener">Open</button>, onOpenChange: (open: boolean) => { log.push(`open:${open}`); }, onOpenChangeComplete: (open: boolean) => { log.push(`complete:${open}`); } };
  // eslint-disable-next-line jsx-a11y/no-autofocus
  const field = <input id="field" autoFocus />, done = ({ close }: { close: () => void }) => <button id="done" onClick={close}>Done</button>;
  const Packaged = (kind === 'Drawer' ? Drawer : Dialog) as typeof Dialog, Root = (kind === 'DrawerRoot' ? DrawerRoot : DialogRoot) as typeof DialogRoot;
  const overlay = kind === 'Popover' ? <Popover {...given} label="Files">{field}<button id="done" onClick={() => document.getElementById('opener')!.click()}>Done</button></Popover>
    : kind === 'Dialog' || kind === 'Drawer' ? <Packaged {...given} title="Files" description="Add the files." closeLabel="Close" footer={done}>{field}</Packaged>
    : <Root {...given}>{context => <><DialogHeader><DialogTitle>Files</DialogTitle></DialogHeader><DialogBody><DialogDescription>Add the files.</DialogDescription>{field}</DialogBody><DialogFooter>{done(context)}</DialogFooter></>}</Root>;
  const run = (action: () => unknown) => act(async () => { action(); await settled(); });
  await run(() => root.render(overlay));
  return { log, run, unmount: async () => { await act(() => root.unmount()); container.remove(); } };
};
overlayContentCases('React', mount);
popoverMotionCases('React', mount);

it('[OVERLAY-CONTENT-09] a control that comes with the opening can ask for the first focus, also in a dialog without a title', async () => {
  stubNativeDialog(); const container = document.createElement('div'); document.body.append(container); const root = createRoot(container);
  // The application renders with the opening and gives another ref, which React attaches while the content comes.
  function Application() {
    const [open, setOpen] = useState(false);
    return <DialogRoot ref={() => {}} open={open} onOpenChange={setOpen} aria-label="Search" mount="visited" trigger={<button id="opener">Open</button>}><button>First</button><input id="field" autoFocus /></DialogRoot>;
  }
  await act(() => root.render(<Application />));
  const opener = container.querySelector<HTMLButtonElement>('#opener')!; opener.focus();
  expect((await focusPath(() => act(() => opener.click()))).map(({ id }) => id)).toEqual(['field']); await act(() => root.unmount()); container.remove();
});
it('[OVERLAY-CONTENT-08] the server renders the content of an open overlay only, and the browser takes it over without a difference', async () => {
  stubNativeDialog(); const container = document.createElement('div'); document.body.append(container); const error = vi.spyOn(console, 'error').mockImplementation(() => {}), recovered = vi.fn(); let root!: Root;
  const page = <StrictMode>{([false, true] as const).flatMap(open => (['visited', 'active'] as const).map(mount => <section key={`${open} ${mount}`}>
    <Dialog title="Files" closeLabel="Close" mount={mount} defaultOpen={open} footer={<button>Done</button>}><input /></Dialog><DrawerRoot aria-label="Filters" mount={mount} defaultOpen={open}><input /></DrawerRoot><Popover label="Notes" trigger={<button>Notes</button>} mount={mount} defaultOpen={open}><input /></Popover>
  </section>))}</StrictMode>;
  container.innerHTML = renderToString(page); const fields = () => [...container.querySelectorAll('section')].map(section => section.querySelectorAll('input').length); expect(fields()).toEqual([0, 0, 3, 3]); const nodes = [...container.querySelectorAll('*')];
  await act(async () => { root = hydrateRoot(container, page, { onRecoverableError: recovered }); }); expect(error).not.toHaveBeenCalled(); expect(recovered).not.toHaveBeenCalled(); expect(fields()).toEqual([0, 0, 3, 3]); expect([...container.querySelectorAll('*')]).toEqual(nodes);
  await act(() => root.unmount()); container.remove(); vi.restoreAllMocks();
});
