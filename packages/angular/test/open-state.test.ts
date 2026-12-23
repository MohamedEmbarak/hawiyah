import './fixtures/texts';
import { reflectComponentType, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as library from '@hawiyah/angular';
import { page } from './fixtures/page';

// CONTRACT.md "Controlled and observable state": who hears about a change of `open`, and when.
beforeAll(() => TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting()));
// As in a browser, the close event of a dialog follows in a later task.
beforeEach(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement, value?: string) { if (!this.open) return; this.open = false; if (value !== undefined) this.returnValue = value; setTimeout(() => this.dispatchEvent(new Event('close'))); } });
});
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
const settled = () => new Promise(resolve => setTimeout(resolve, 5));

const dialog = 'title="Review" closeLabel="Close"', verification = 'label="Official site" detailsLabel="Check" domainLabel="Domain" domainDescription="Matches" httpsLabel="HTTPS" httpsDescription="Secure"';
const components: Record<string, string> = {
  'hw-dialog': dialog, 'hw-drawer': dialog, 'hw-confirm-dialog': 'title="Delete" description="The file is gone afterwards." confirmLabel="Delete" cancelLabel="Keep"', 'hw-navigation-drawer': `${dialog} navigationLabel="Main" [items]="[]"`,
  'hw-popover': 'label="Details" triggerLabel="Details"', 'hw-menu': 'label="Actions" triggerLabel="Actions" [items]="items"',
  'hw-collapsible': 'label="Details"', 'hw-combobox': 'label="City" emptyMessage="None" [getResultsMessage]="name" [options]="items"',
  'hw-filter-panel': 'label="Filter requests" filterLabel="Filter" applyLabel="Apply"', 'hw-filter-group': 'label="Status"',
  'hw-portal-header': 'brand="Portal" menuLabel="Menu" navigationLabel="Main" [links]="links"', 'hw-site-verification': verification,
  'hw-cookie-consent': 'title="Cookies" description="We use cookies." acceptLabel="Accept" rejectLabel="Reject"',
};
const state = () => ({ open: false, disabled: false, changed: vi.fn(), closed: vi.fn(), name: String, items: [{ value: 'a', label: 'A' }], links: [{ label: 'Home', href: '#home' }] });

describe('open', () => {
  it('[OPEN-03] the table below has every component whose open state is an output', () => {
    const declared = Object.values(library).flatMap(type => typeof type === 'function' ? reflectComponentType(type as Type<unknown>) ?? [] : []);
    expect(Object.keys(components).sort()).toEqual(declared.filter(component => component.outputs.some(output => output.templateName === 'openChange')).map(component => component.selector).sort());
  });

  for (const [tag, inputs] of Object.entries(components)) it(`[OPEN-03] ${tag}: what the application writes to open is not reported back to it`, async () => {
    const data = state(); const { update } = page(`<${tag} ${inputs} [open]="open" (openChange)="changed($event)" />`, data);
    for (const open of [true, false, true, false]) { update({ open }); await settled(); update(); }
    expect(data.changed).not.toHaveBeenCalled();
  });

  for (const tag of ['hw-dialog', 'hw-drawer', 'hw-confirm-dialog', 'hw-navigation-drawer', 'hw-popover', 'hw-menu']) it(`[OPEN-04] ${tag}: show() and close() report the change at once and once, and a call that changes nothing reports nothing`, async () => {
    const data = state(); const { root, state: host, fixture } = page(`<button type="button" id="show" (click)="part.show(); part.show()">Show</button><button type="button" id="close" (click)="part.close(); part.close()">Close</button><${tag} #part ${components[tag]} [(open)]="open" (openChange)="changed($event)" />`, data);
    const press = async (id: string) => { root.querySelector<HTMLElement>(id)!.click(); const heard = data.changed.mock.calls.flat(), open = host.open; fixture.detectChanges(); await settled(); fixture.detectChanges(); expect(data.changed.mock.calls.flat()).toEqual(heard); return [heard, open]; };
    expect(await press('#close')).toEqual([[], false]);
    expect(await press('#show')).toEqual([[true], true]);
    expect(await press('#close')).toEqual([[true, false], false]);
  });

  for (const tag of ['hw-dialog', 'hw-drawer', 'hw-navigation-drawer']) {
    it(`[OPEN-06] ${tag}: a close event that arrives late does not undo what the application has decided since`, async () => {
      const data = state(); const { root, update, state: host } = page(`<${tag} ${components[tag]} [(open)]="open" (openChange)="changed($event)" />`, data), dialog = root.querySelector('dialog')!;
      update({ open: true }); update({ open: false }); expect(dialog.open).toBe(false);
      // The press that opens it again is handled before the event and before the next change detection.
      host.open = true; await settled(); update();
      expect(dialog.open).toBe(true); expect(data.changed).not.toHaveBeenCalled();
    });
    it(`[OPEN-06] ${tag}: a change of another input between close() and the close event does not open it again`, async () => {
      const { root, fixture } = page(`<button type="button" (click)="part.close(); title = 'Saved'">Save</button><${tag} #part ${components[tag]!.replace('title="Review"', '[title]="title"')} open />`, { ...state(), title: 'Review' }), dialog = root.querySelector('dialog')!;
      expect(dialog.open).toBe(true); root.querySelector<HTMLElement>('button')!.click(); fixture.detectChanges(); expect(dialog.textContent).toContain('Saved');
      expect(dialog.open).toBe(false); await settled(); fixture.detectChanges(); expect(dialog.open).toBe(false);
    });
  }

  for (const tag of ['hw-dialog', 'hw-drawer']) it(`[OPEN-08] ${tag}: (closed) gives the value of this closing, not the one of an earlier closing`, async () => {
    const data = state(); const { root, update } = page(`<${tag} #part ${components[tag]} [(open)]="open" (closed)="closed($event)"><button type="button" id="delete" (click)="part.close('delete')">Delete</button></${tag}>`, data), dialog = root.querySelector('dialog')!;
    update({ open: true }); root.querySelector<HTMLElement>('#delete')!.click(); await settled(); update();
    // Escape: the browser closes the dialog without a value. Then the application closes it.
    update({ open: true }); dialog.close(); await settled(); update();
    update({ open: true }); update({ open: false }); await settled(); update();
    expect(data.closed.mock.calls).toEqual([['delete'], [''], ['']]);
  });

  for (const tag of ['hw-popover', 'hw-menu']) it(`[OPEN-05] ${tag}: disabling it while it is open closes it, and reports that once, after the change detection`, async () => {
    const data = state(); const { root, update, state: host } = page(`<p>{{ open }}</p><${tag} ${components[tag]} [disabled]="disabled" [(open)]="open" (openChange)="changed($event)" />`, data);
    update({ open: true }); await settled(); update(); expect(root.querySelector('p')!.textContent).toBe('true');
    update({ disabled: true }); await settled(); update();
    expect(data.changed.mock.calls).toEqual([[false]]); expect(host.open).toBe(false); expect(root.querySelector('p')!.textContent).toBe('false');
    expect(root.querySelector('[aria-controls]')!.getAttribute('aria-expanded')).toBe('false');
  });

  for (const tag of ['hw-popover', 'hw-menu']) it(`[OPEN-07] ${tag}: a disabled popup that the application opens stays closed and reports that once`, async () => {
    const data = state(); const { root, update, state: host } = page(`<p>{{ open }}</p><${tag} ${components[tag]} disabled [(open)]="open" (openChange)="changed($event)" />`, data);
    update({ open: true }); await settled(); update();
    expect(data.changed.mock.calls).toEqual([[false]]); expect(host.open).toBe(false); expect(root.querySelector('p')!.textContent).toBe('false');
    expect(root.querySelector<HTMLElement>('.hw-popover-panel, [role="menu"]')!.hidden).toBe(true); expect(root.querySelector('[aria-controls]')!.getAttribute('aria-expanded')).toBe('false');
  });
});
