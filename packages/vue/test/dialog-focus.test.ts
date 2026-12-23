import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, mergeProps, nextTick, ref } from 'vue';
import type { App } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { Dialog } from '../src/dialog.js';
import { Drawer } from '../src/drawer.js';
import { NavigationDrawer } from '../src/navigation-drawer.js';

const apps: App[] = [];
// As in a browser, closing returns focus at once and the close event follows in a later task.
beforeEach(() => {
  const before = new WeakMap<HTMLDialogElement, HTMLElement>();
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { before.set(this, document.activeElement as HTMLElement); this.open = true; this.querySelector('button')!.focus(); } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; before.get(this)?.focus(); setTimeout(() => this.dispatchEvent(new Event('close'))); } });
});
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });
type Trigger = { attrs: Record<string, unknown>; open: boolean };
const settled = async () => { await nextTick(); await new Promise(resolve => setTimeout(resolve, 5)); };
async function mount(Component: typeof Dialog | typeof Drawer, focusTrigger = true) {
  const container = document.createElement('div'); document.body.append(container);
  const app = createApp({ render: () => [h(Component, { title: 'Review', closeLabel: 'Close' }, { trigger: ({ attrs }: Trigger) => h('button', { 'data-opener': '', ...attrs }, 'Open') }), h('input')] });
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

const drawer = { navigationLabel: 'Main', items: [] };
for (const [Component, own] of [[Dialog, {}], [Drawer, {}], [NavigationDrawer, drawer]] as const) {
  const props = { title: 'Review', closeLabel: 'Close', ...own };
  it(`[TRIGGER-09] the trigger slot of ${Component.name} has the shape of the popup slots: attrs opens the dialog and open is its state`, async () => {
    const container = document.createElement('div'); document.body.append(container); const pressed = vi.fn();
    const app = createApp({ render: () => h(Component, props, { trigger: ({ attrs, open }: Trigger) => h('button', mergeProps(attrs, { class: 'own', onClick: pressed }), open ? 'Open' : 'Closed') }) });
    apps.push(app); app.mount(container); await nextTick(); const trigger = container.querySelector<HTMLButtonElement>('.own')!, dialog = container.querySelector('dialog')!;
    expect([trigger.textContent, trigger.getAttribute('aria-haspopup'), trigger.hasAttribute('aria-expanded')]).toEqual(['Closed', 'dialog', false]);
    // The button is not focused before the press, as in Safari: the dialog knows it from the event.
    trigger.click(); await nextTick(); expect(dialog.open).toBe(true); expect(trigger.textContent).toBe('Open'); expect(pressed).toHaveBeenCalledOnce();
    dialog.close(); await settled(); expect(trigger.textContent).toBe('Closed'); expect(document.activeElement).toBe(trigger);
  });

  it(`[TRIGGER-10] the server renders the trigger of ${Component.name} with its state, and the client takes it over without a mismatch`, async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), error = vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const defaultOpen of [false, true]) {
      const view = { render: () => h(Component, { ...props, defaultOpen }, { trigger: ({ attrs, open }: Trigger) => h('button', { class: 'own', ...attrs }, open ? 'Open' : 'Closed') }) };
      const container = document.createElement('div'); document.body.append(container); container.innerHTML = await renderToString(createSSRApp(view));
      const trigger = container.querySelector('.own')!; expect(trigger.outerHTML).toBe(`<button class="own" aria-haspopup="dialog">${defaultOpen ? 'Open' : 'Closed'}</button>`);
      const app = createSSRApp(view); apps.push(app); app.mount(container); await nextTick(); expect(container.querySelector('.own')).toBe(trigger); expect(container.querySelector('dialog')!.open).toBe(defaultOpen);
    }
    expect([...warn.mock.calls, ...error.mock.calls]).toEqual([]); warn.mockRestore(); error.mockRestore();
  });
}

it('[dialog-focus] show() of a NavigationDrawer takes the element that focus returns to', async () => {
  const container = document.createElement('div'); document.body.append(container); const controller = ref<{ show(trigger?: HTMLElement | Event): void }>();
  const app = createApp({ render: () => [h('button', { 'data-opener': '' }, 'Open'), h(NavigationDrawer, { ref: controller, title: 'Review', closeLabel: 'Close', ...drawer })] });
  apps.push(app); app.mount(container); await nextTick(); const opener = container.querySelector<HTMLButtonElement>('[data-opener]')!, dialog = container.querySelector('dialog')!;
  controller.value!.show(opener); await nextTick(); expect(dialog.open).toBe(true); dialog.close(); await settled(); expect(document.activeElement).toBe(opener);
});
