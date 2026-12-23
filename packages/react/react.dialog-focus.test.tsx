import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { Dialog } from './src/dialog.js';
import { Drawer } from './src/drawer.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots: ReturnType<typeof createRoot>[] = [];
// As in a browser, closing returns focus at once and the close event follows in a later task.
beforeEach(() => {
  const before = new WeakMap<HTMLDialogElement, HTMLElement>();
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { before.set(this, document.activeElement as HTMLElement); this.open = true; this.querySelector('button')!.focus(); } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; before.get(this)?.focus(); setTimeout(() => this.dispatchEvent(new Event('close'))); } });
});
afterEach(async () => { for (const root of roots.splice(0)) await act(() => root.unmount()); document.body.replaceChildren(); });
const settled = () => act(() => new Promise<void>(resolve => setTimeout(resolve, 5)));
async function mount(Component: typeof Dialog | typeof Drawer, focusTrigger = true) {
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); roots.push(root);
  await act(() => root.render(<><Component title="Review" closeLabel="Close" trigger={<button data-opener>Open</button>} /><input /></>));
  const opener = container.querySelector<HTMLButtonElement>('[data-opener]')!; const dialog = container.querySelector('dialog')!;
  if (focusTrigger) opener.focus();
  await act(() => opener.click()); expect(dialog.open).toBe(true); expect(document.activeElement).not.toBe(opener);
  return { root, opener, dialog, field: container.querySelector('input')! };
}

for (const Component of [Dialog, Drawer]) {
  it(`[dialog-focus] a closed ${Component.name} returns focus to the button that opened it, focused or not`, async () => {
    // Safari does not focus a button that is clicked.
    for (const focusTrigger of [true, false]) {
      const { opener, dialog } = await mount(Component, focusTrigger);
      await act(() => dialog.dispatchEvent(new Event('cancel', { cancelable: true }))); await settled();
      expect(dialog.open).toBe(false); expect(document.activeElement).toBe(opener); opener.blur();
    }
  });

  it(`[dialog-focus] a ${Component.name} that the browser closes returns focus to a button that was not focused`, async () => {
    const { opener, dialog } = await mount(Component, false);
    await act(() => dialog.close()); await settled(); expect(document.activeElement).toBe(opener);
  });

  it(`[dialog-reopen] a ${Component.name} that opens again before the close event arrives stays open`, async () => {
    const container = document.createElement('div'); document.body.append(container);
    const root = createRoot(container); roots.push(root); const asked: boolean[] = [];
    const render = (open: boolean) => act(() => root.render(<Component title="Review" closeLabel="Close" open={open} onOpenChange={value => { asked.push(value); }} />));
    await render(true); const dialog = container.querySelector('dialog')!; expect(dialog.open).toBe(true);
    await render(false); expect(dialog.open).toBe(false);
    await render(true); expect(dialog.open).toBe(true);
    await settled(); expect(dialog.open).toBe(true); expect(asked).toEqual([]);
  });

  it(`[dialog-unmount] an open ${Component.name} that the application removes closes and returns focus, and reports nothing`, async () => {
    // A browser returns no focus for a dialog that has left the page, so the component has to.
    Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; setTimeout(() => this.dispatchEvent(new Event('close'))); } });
    const container = document.createElement('div'); document.body.append(container);
    const root = createRoot(container); roots.push(root); const asked: boolean[] = [];
    const render = (shown: boolean) => act(() => root.render(<><button data-opener>Open</button>{shown && <Component title="Review" closeLabel="Close" defaultOpen onOpenChange={value => { asked.push(value); }} />}</>));
    await render(false); const opener = container.querySelector<HTMLButtonElement>('[data-opener]')!; opener.focus();
    await render(true); const dialog = container.querySelector('dialog')!; expect(dialog.open).toBe(true); expect(document.activeElement).not.toBe(opener);
    await render(false); expect(dialog.open).toBe(false); expect(document.activeElement).toBe(opener);
    await settled(); expect(document.activeElement).toBe(opener); expect(asked).toEqual([]);
  });

  it(`[dialog-focus] focus that moves on before the close event of a ${Component.name} arrives stays`, async () => {
    const { dialog, field } = await mount(Component);
    await act(() => dialog.dispatchEvent(new Event('cancel', { cancelable: true })));
    expect(dialog.open).toBe(false); field.focus(); await settled(); expect(document.activeElement).toBe(field);
    dialog.showModal(); await act(() => dialog.close()); field.focus(); await settled(); expect(document.activeElement).toBe(field);
  });
}
