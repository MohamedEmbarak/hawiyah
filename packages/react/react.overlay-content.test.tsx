import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Dialog, DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogRoot, DialogTitle, Drawer, DrawerRoot, Popover } from './src/index.js';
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
