import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import type { App, Component, VNode } from 'vue';
import * as library from '../src/index.js';

// CONTRACT.md "Controlled and observable state": who hears about a change of `open`, and when. The same ids as in the React and Angular tests.
const apps: App[] = []; let container: HTMLDivElement;
// As in a browser, the close event of a dialog follows in a later task.
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { if (!this.open) return; this.open = false; setTimeout(() => this.dispatchEvent(new Event('close'))); } });
});
afterEach(() => { apps.splice(0).forEach(app => app.unmount()); document.body.replaceChildren(); });
function mount(render: () => VNode | VNode[]) { container = document.createElement('div'); document.body.append(container); const app = createApp({ render }); apps.push(app); app.mount(container); }
const settled = async () => { await nextTick(); await new Promise(resolve => setTimeout(resolve, 5)); await nextTick(); };

const dialog = { title: 'Review', closeLabel: 'Close' }, items = [{ value: 'a', label: 'A' }];
const components: Record<string, Record<string, unknown>> = {
  Dialog: dialog, Drawer: dialog, DialogRoot: { 'aria-label': 'Review' }, DrawerRoot: { 'aria-label': 'Review' }, ConfirmDialog: { title: 'Delete', confirmLabel: 'Delete', cancelLabel: 'Keep' }, NavigationDrawer: { ...dialog, navigationLabel: 'Main', items: [] },
  Popover: { label: 'Details', triggerLabel: 'Details' }, Menu: { label: 'Actions', triggerLabel: 'Actions', items },
  Collapsible: { label: 'Details' }, Combobox: { label: 'City', emptyMessage: 'None', getResultsMessage: String, options: items },
  FilterPanel: { label: 'Filter requests', filterLabel: 'Filter', applyLabel: 'Apply' }, FilterGroup: { label: 'Status' },
  PortalHeader: { brand: 'Portal', menuLabel: 'Menu', navigationLabel: 'Main', links: [{ label: 'Home', href: '#home' }] },
  SiteVerification: { label: 'Official site', detailsLabel: 'Check', domainLabel: 'Domain', domainDescription: 'Matches', httpsLabel: 'HTTPS', httpsDescription: 'Secure' },
  CookieConsent: { title: 'Cookies', description: 'We use cookies.', acceptLabel: 'Accept', rejectLabel: 'Reject' },
};
const part = (name: string, props: Record<string, unknown>) => h((library as unknown as Record<string, Component>)[name]!, { ...components[name], ...props });

describe('open', () => {
  it('[OPEN-03] the table above has every component whose open state is an event', () => {
    const declared = Object.entries(library).filter(([, component]) => { const events = (component as { emits?: string[] | object }).emits ?? {}; return Array.isArray(events) ? events.includes('update:open') : 'update:open' in events; });
    expect(Object.keys(components).sort()).toEqual(declared.map(([name]) => name).sort());
  });

  it.each(Object.keys(components))('[OPEN-03] %s: what the application writes to open is not reported back to it', async name => {
    const open = ref(false), changed = vi.fn(); mount(() => part(name, { open: open.value, 'onUpdate:open': changed })); await settled();
    for (const next of [true, false, true, false]) { open.value = next; await settled(); }
    expect(changed).not.toHaveBeenCalled();
  });

  const overlays = ['Dialog', 'Drawer', 'DialogRoot', 'DrawerRoot', 'ConfirmDialog', 'NavigationDrawer', 'Popover', 'Menu', 'Combobox'];
  it.each(overlays.flatMap(name => [true, false].map(bound => [name, bound] as const)))('[OPEN-04] %s: show() and close() report the change at once and once, and a call that changes nothing reports nothing (bound: %s)', async (name, bound) => {
    const open = ref(false), heard: boolean[] = [], instance = ref<{ show(): void; close(): void }>();
    mount(() => part(name, { ref: instance, ...(bound ? { open: open.value } : {}), 'onUpdate:open': (next: boolean) => { heard.push(next); open.value = next; } })); await settled(); const { show, close } = instance.value!;
    close(); close(); expect(heard).toEqual([]); show(); show(); expect(heard).toEqual([true]); await settled(); expect(heard).toEqual([true]);
    close(); close(); expect(heard).toEqual([true, false]); await settled(); expect(heard).toEqual([true, false]);
    // Both in one task: the last call decides.
    show(); close(); await settled(); expect(heard).toEqual([true, false, true, false]); expect(open.value).toBe(false);
    expect(container.querySelector('dialog')?.open ?? !container.querySelector<HTMLElement>('.hw-popover-panel, [role="menu"], [role="listbox"]')!.hidden).toBe(false);
  });

  it.each(['Popover', 'Menu'])('[OPEN-04] %s: close() of a closed popup leaves the focus where it is', async name => {
    const instance = ref<{ close(): void }>(); mount(() => [h('input'), part(name, { ref: instance })]); const field = container.querySelector('input')!;
    field.focus(); instance.value!.close(); await settled(); expect(document.activeElement).toBe(field);
  });

  it.each(['Popover', 'Menu'])('[OPEN-07] %s: a disabled popup that the application opens stays closed and reports that once', async name => {
    const open = ref(false), changed = vi.fn(), panel = () => container.querySelector<HTMLElement>('.hw-popover-panel, [role="menu"]')!;
    mount(() => part(name, { disabled: true, open: open.value, 'onUpdate:open': (next: boolean) => { changed(next); open.value = next; } }));
    open.value = true; await settled(); expect(changed.mock.calls).toEqual([[false]]); expect(open.value).toBe(false); expect(panel().hidden).toBe(true);
    // The application keeps its value: the popup is closed all the same, and its trigger says so.
    for (const props of [{ open: true }, { defaultOpen: true }]) {
      changed.mockClear(); mount(() => part(name, { disabled: true, ...props, 'onUpdate:open': changed })); await settled();
      expect(panel().hidden).toBe(true); expect(container.querySelector('[aria-controls]')!.getAttribute('aria-expanded')).toBe('false'); expect(changed.mock.calls).toEqual([[false]]);
    }
  });
});
