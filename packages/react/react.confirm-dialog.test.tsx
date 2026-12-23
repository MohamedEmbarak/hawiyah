import { act, useReducer, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ConfirmDialog, useConfirm, type ConfirmOptions } from './src/index.js';
import { confirmDialogCases, fieldsOf, texts, type ConfirmCase, type MountConfirm, type MountQuestions } from '../../tests/helpers/confirm-dialog-cases';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const run = (action: () => unknown) => act(async () => { action(); await new Promise(resolve => setTimeout(resolve)); });
const place = () => { const container = document.createElement('div'); document.body.append(container); const root = createRoot(container); return { root, unmount: async () => { await act(() => root.unmount()); container.remove(); } }; };

const mount: MountConfirm = async first => {
  const { root, unmount } = place(), log: string[] = []; let options: ConfirmCase = first; let render!: () => void; let change!: (open: boolean) => void;
  function Application() {
    const [open, setOpen] = useState(first.open ?? false); [, render] = useReducer((count: number) => count + 1, 0); change = setOpen;
    const { open: _open, texts: given, content, ...rest } = options;
    return <><button id="opener" onClick={() => setOpen(true)}>Open</button><button id="next">Next</button>
      <ConfirmDialog {...(given === false ? { title: '', description: '', confirmLabel: '' } : texts)} {...rest} open={open} onOpenChange={value => { log.push(`open:${value}`); setOpen(value); }} onConfirm={data => log.push(`confirm:${fieldsOf(data)}`)}>{content && <input id="reason" name="reason" required />}</ConfirmDialog></>;
  }
  await act(() => root.render(<Application />));
  return { log, run, unmount, update: next => run(() => { options = { ...options, ...next }; if (next.open !== undefined) change(next.open); render(); }) };
};
const mountQuestions: MountQuestions = async () => {
  const { root, unmount } = place(), asks: Array<(options: ConfirmOptions) => Promise<boolean>> = [];
  function Asking({ index }: { index: number }) { const { confirm, dialogProps } = useConfirm(); asks[index] = confirm; return <ConfirmDialog {...dialogProps} />; }
  await act(() => root.render(<><button id="opener">Open</button><button id="other">Other</button><Asking index={0} /><Asking index={1} /></>));
  return { run, unmount, ask: (index, options) => asks[index]!(options) };
};
confirmDialogCases('React', mount, mountQuestions);

it('[CONFIRM-SERVER-01] the page of the server names the dialog, and a question there has the answer false', async () => {
  let answer: Promise<boolean> | undefined;
  function Application() { const { dialogProps } = useConfirm(); return <ConfirmDialog {...dialogProps} {...texts} />; }
  const page = new DOMParser().parseFromString(renderToString(<Application />), 'text/html'), dialog = page.querySelector('dialog')!;
  expect([dialog.getAttribute('role'), ...['aria-labelledby', 'aria-describedby'].map(name => page.getElementById(dialog.getAttribute(name)!)?.textContent)]).toEqual(['alertdialog', texts.title, texts.description]);
  const { document } = globalThis; Reflect.deleteProperty(globalThis, 'document');
  try { renderToString(<Asks />); } finally { Object.defineProperty(globalThis, 'document', { configurable: true, writable: true, value: document }); }
  function Asks() { const { confirm } = useConfirm(); answer = confirm(texts); return null; }
  await expect(answer).resolves.toBe(false);
});
