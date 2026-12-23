import { afterEach, beforeEach, expect, it } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import type { App } from 'vue';
import { Dialog } from '../src/dialog.js';
import { Drawer } from '../src/drawer.js';

const apps: App[] = [];
// As in a browser, closing returns focus at once and the close event follows in a later task.
beforeEach(() => {
  const before = new WeakMap<HTMLDialogElement, HTMLElement>();
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { before.set(this, document.activeElement as HTMLElement); this.open = true; this.querySelector('button')!.focus(); } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; before.get(this)?.focus(); setTimeout(() => this.dispatchEvent(new Event('close'))); } });
});
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });
const settled = async () => { await nextTick(); await new Promise(resolve => setTimeout(resolve, 5)); };
async function mount(Component: typeof Dialog | typeof Drawer, focusTrigger = true) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render: () => [h(Component, { title: 'Review', closeLabel: 'Close' }, { trigger: ({ open }: { open: () => void }) => h('button', { 'data-opener': '', onClick: open }, 'Open') }), h('input')] });
  apps.push(app); app.mount(container); await nextTick();
  const opener = container.querySelector<HTMLButtonElement>('[data-opener]')!; const dialog = container.querySelector('dialog')!;
  if (focusTrigger) opener.focus();
  opener.click(); await nextTick(); expect(dialog.open).toBe(true); expect(document.activeElement).not.toBe(opener);
  return { opener, dialog, field: container.querySelector('input')! };
}

for (const Component of [Dialog, Drawer]) {
  it(`[dialog-focus] a closed ${Component.name} returns focus to the button that opened it, focused or not`, async () => {
    // Safari does not focus a button that is clicked.
    for (const focusTrigger of [true, false]) {
      const { opener, dialog } = await mount(Component, focusTrigger);
      dialog.dispatchEvent(new Event('cancel', { cancelable: true })); await settled();
      expect(dialog.open).toBe(false); expect(document.activeElement).toBe(opener); opener.blur();
    }
  });

  it(`[dialog-focus] show() of a ${Component.name} takes the element that focus returns to`, async () => {
    const container = document.createElement('div'); document.body.append(container);
    const controller = ref<{ show(trigger?: HTMLElement): void }>();
    const app = createApp({ render: () => [h('button', { 'data-opener': '' }, 'Open'), h(Component, { ref: controller, title: 'Review', closeLabel: 'Close' })] });
    apps.push(app); app.mount(container); await nextTick();
    const opener = container.querySelector<HTMLButtonElement>('[data-opener]')!; const dialog = container.querySelector('dialog')!;
    controller.value!.show(opener); await nextTick(); dialog.close(); await settled(); expect(document.activeElement).toBe(opener);
  });

  it(`[dialog-unmount] an open ${Component.name} that the application removes closes and returns focus, and reports nothing`, async () => {
    // A browser returns no focus for a dialog that has left the page, so the component has to.
    Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; setTimeout(() => this.dispatchEvent(new Event('close'))); } });
    const container = document.createElement('div'); document.body.append(container);
    const shown = ref(false); const asked: boolean[] = [];
    const app = createApp({ render: () => [h('button', { 'data-opener': '' }, 'Open'), shown.value ? h(Component, { title: 'Review', closeLabel: 'Close', defaultOpen: true, 'onUpdate:open': (value: boolean) => { asked.push(value); } }) : undefined] });
    apps.push(app); app.mount(container); const opener = container.querySelector<HTMLButtonElement>('[data-opener]')!; opener.focus();
    shown.value = true; await nextTick(); const dialog = container.querySelector('dialog')!; expect(dialog.open).toBe(true); expect(document.activeElement).not.toBe(opener);
    shown.value = false; await nextTick(); expect(dialog.open).toBe(false); expect(document.activeElement).toBe(opener);
    await settled(); expect(document.activeElement).toBe(opener); expect(asked).toEqual([]);
  });

  it(`[dialog-reopen] a ${Component.name} that opens again before the close event arrives stays open`, async () => {
    const open = ref(true); const asked: boolean[] = [];
    const container = document.createElement('div'); document.body.append(container);
    const app = createApp({ render: () => h(Component, { title: 'Review', closeLabel: 'Close', open: open.value, 'onUpdate:open': (value: boolean) => { asked.push(value); open.value = value; } }) });
    apps.push(app); app.mount(container); await nextTick();
    const dialog = container.querySelector('dialog')!; expect(dialog.open).toBe(true);
    open.value = false; await nextTick(); expect(dialog.open).toBe(false);
    open.value = true; await nextTick(); expect(dialog.open).toBe(true);
    await settled(); expect(dialog.open).toBe(true); expect(asked).toEqual([]);
    dialog.close(); await settled(); expect(dialog.open).toBe(false); expect(asked).toEqual([false]);
  });

  it(`[dialog-focus] focus that moves on before the close event of a ${Component.name} arrives stays`, async () => {
    const { dialog, field } = await mount(Component);
    dialog.dispatchEvent(new Event('cancel', { cancelable: true })); await nextTick();
    expect(dialog.open).toBe(false); field.focus(); await settled(); expect(document.activeElement).toBe(field);
  });
}
