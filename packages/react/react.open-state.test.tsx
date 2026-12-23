// @vitest-environment jsdom
import { act, useState } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Collapsible, Combobox, ConfirmDialog, CookieConsent, Dialog, DialogRoot, Drawer, DrawerRoot, FilterGroup, FilterPanel, Menu, NavigationDrawer, Popover, PortalHeader, SiteVerification } from './src/index.js';

// CONTRACT.md "Controlled and observable state": who hears about a change of `open`, and when. The same ids as in the Vue and Angular tests.
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement, root: Root;
// As in a browser, the close event of a dialog follows in a later task.
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { if (!this.open) return; this.open = false; setTimeout(() => this.dispatchEvent(new Event('close'))); } });
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); });
const render = (node: ReactNode) => act(async () => { root.render(node); await new Promise(resolve => setTimeout(resolve, 5)); });

type Open = { open?: boolean; defaultOpen?: boolean; disabled?: boolean; onOpenChange?: (open: boolean) => void };
const dialog = { title: 'Review', closeLabel: 'Close' }, items = [{ value: 'a', label: 'A' }], trigger = <button type="button">Open</button>;
const components: Record<string, (state: Open) => ReactNode> = {
  Dialog: state => <Dialog {...dialog} {...state} />, Drawer: state => <Drawer {...dialog} {...state} />, DialogRoot: state => <DialogRoot aria-label="Review" {...state} />, DrawerRoot: state => <DrawerRoot aria-label="Review" {...state} />,
  ConfirmDialog: state => <ConfirmDialog title="Delete" confirmLabel="Delete" cancelLabel="Keep" {...state} />, NavigationDrawer: state => <NavigationDrawer {...dialog} navigationLabel="Main" items={[]} {...state} />,
  Popover: state => <Popover label="Details" trigger={trigger} {...state} />, Menu: state => <Menu label="Actions" trigger={trigger} items={items} {...state} />,
  Collapsible: state => <Collapsible label="Details" {...state} />, Combobox: state => <Combobox label="City" emptyMessage="None" getResultsMessage={String} options={items} {...state} />,
  FilterPanel: state => <FilterPanel label="Filter requests" filterLabel="Filter" applyLabel="Apply" {...state} />, FilterGroup: state => <FilterGroup label="Status" {...state} />,
  PortalHeader: state => <PortalHeader brand="Portal" menuLabel="Menu" navigationLabel="Main" links={[{ label: 'Home', href: '#home' }]} {...state} />,
  SiteVerification: state => <SiteVerification label="Official site" detailsLabel="Check" domainLabel="Domain" domainDescription="Matches" httpsLabel="HTTPS" httpsDescription="Secure" {...state} />,
  CookieConsent: state => <CookieConsent title="Cookies" description="We use cookies." acceptLabel="Accept" rejectLabel="Reject" {...state} />,
};

describe('open', () => {
  it.each(Object.entries(components))('[OPEN-03] %s: what the application writes to open is not reported back to it', async (_, view) => {
    const changed = vi.fn(); await render(view({ open: false, onOpenChange: changed }));
    for (const open of [true, false, true, false]) await render(view({ open, onOpenChange: changed }));
    expect(changed).not.toHaveBeenCalled();
  });

  it.each(['Popover', 'Menu'])('[OPEN-07] %s: a disabled popup that the application opens stays closed and reports that once', async name => {
    const changed = vi.fn(), panel = () => container.querySelector<HTMLElement>('.hw-popover-panel, [role="menu"]')!;
    function Page() { const [open, setOpen] = useState(false); return <><button id="open" onClick={() => setOpen(true)}>Open</button><output>{String(open)}</output>{components[name]!({ open, disabled: true, onOpenChange: next => { changed(next); setOpen(next); } })}</>; }
    await render(<Page />); await act(async () => container.querySelector<HTMLElement>('#open')!.click());
    expect(changed.mock.calls).toEqual([[false]]); expect(container.querySelector('output')!.textContent).toBe('false'); expect(panel().hidden).toBe(true);
    // The application keeps its value: the popup is closed all the same, and its trigger says so.
    for (const state of [{ open: true }, { defaultOpen: true }]) {
      changed.mockClear(); await render(<div key={JSON.stringify(state)}>{components[name]!({ ...state, disabled: true, onOpenChange: changed })}</div>);
      expect(panel().hidden).toBe(true); expect(container.querySelector('[aria-controls]')!.getAttribute('aria-expanded')).toBe('false'); expect(changed.mock.calls).toEqual([[false]]);
    }
  });
});
