// @vitest-environment jsdom
import { resetTextWarnings } from '@hawiyah/core';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { createCalendar, createCookieConsent, createDatePicker, createMenu, createPopover, createSearchField, createToastRegion, createToggleGroup, createTooltip } from '../src/index.js';
import type { CarouselOptions, CookieConsentOptions, DataTableController, DrawerController, DrawerOptions, MenuController, MultiSelectController, PinInputController, RangeSliderController, RatingController, TagInputController, ToastRegionController, TooltipController } from '../src/index.js';

// Vanilla fixtures of the cross-adapter state names, triggers and events (the same ids in every adapter's state-names test).
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => { resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { document.body.innerHTML = ''; vi.useRealTimers(); vi.restoreAllMocks(); });
function mount(markup: string): HTMLElement { document.body.innerHTML = markup; return document.body.firstElementChild as HTMLElement; }
function key(node: Element, key: string) { node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); }
function details(root: HTMLElement) { const list: Record<string, unknown>[] = []; root.addEventListener('hw:change', event => list.push((event as CustomEvent).detail)); return list; }
const warnings = (name: string) => warn.mock.calls.filter(([message]: unknown[]) => String(message).includes(`"${name}"`)).length;
const settle = async () => { await Promise.resolve(); await Promise.resolve(); };

describe('calendar month', () => {
  const calendar = () => mount('<div data-hw-locale="en-GB" data-hw-value="2026-10-28" aria-label="Date"></div>');
  it('[MONTH-01] browsing reports each new month once; a move inside the month reports none', () => {
    const root = calendar(); const month = vi.fn(); const list = details(root); const controller = createCalendar(root, { onMonthChange: month });
    root.querySelector<HTMLElement>('[data-hw-calendar-action="next"]')!.click(); expect(month.mock.calls).toEqual([['2026-11-01']]); expect(list).toEqual([{ month: '2026-11-01' }]);
    root.querySelector<HTMLElement>('[data-hw-calendar-action="previous"]')!.click(); expect(month).toHaveBeenLastCalledWith('2026-10-01'); month.mockClear();
    root.querySelector<HTMLElement>('[data-hw-date="2026-10-30"]')!.focus(); key(document.activeElement!, 'ArrowRight'); expect(month).not.toHaveBeenCalled();
    key(document.activeElement!, 'ArrowRight'); expect(month.mock.calls).toEqual([['2026-11-01']]); controller.destroy();
  });
  it('[MONTH-02] choosing a day of the shown month reports the value only; an outside day reports both', () => {
    const root = calendar(); const list = details(root); const controller = createCalendar(root);
    root.querySelector<HTMLElement>('[data-hw-date="2026-10-15"]')!.click(); expect(list).toEqual([{ value: '2026-10-15' }, { select: '2026-10-15' }]); list.length = 0;
    root.querySelector<HTMLElement>('[data-hw-date="2026-11-01"]')!.click(); expect(list).toEqual([{ value: '2026-11-01' }, { month: '2026-11-01' }, { select: '2026-11-01' }]); controller.destroy();
  });
  it('[MONTH-03] setMonth notifies like an interaction; a value the application writes reports nothing', () => {
    const root = calendar(); const month = vi.fn(); const controller = createCalendar(root, { onMonthChange: month });
    controller.setValue('2027-01-05'); expect(month).not.toHaveBeenCalled(); controller.setMonth('2027-01-20'); expect(month).not.toHaveBeenCalled();
    controller.setMonth('2027-03-09'); expect(month.mock.calls).toEqual([['2027-03-09']]); controller.destroy();
  });
  it('[MONTH-04] [MONTH-05] a reset shows the first month again and reports it once: the given one, else the one of an initial value inside min and max, else the one of today', async () => {
    vi.setSystemTime('2026-12-15T12:00:00Z');
    for (const [first, reported, options] of [
      ['May 2026', '2026-05-01', { month: '2026-05-01' }], ['May 2026', '2026-05-01', { month: '2026-05-01', value: '2026-10-28' }], ['October 2026', '2026-10-28', { value: '2026-10-28' }],
      ['December 2026', '2026-12-01', { value: '2030-01-15', max: '2027-06-30' }], ['December 2026', '2026-12-01', {}],
    ] as const) {
      const form = mount('<form><div data-hw-locale="en-GB" aria-label="Date"></div></form>') as HTMLFormElement; const root = form.firstElementChild as HTMLElement; const month = vi.fn(); const controller = createCalendar(root, { ...options, name: 'date', onMonthChange: month });
      const heading = () => root.querySelector('h3')!.textContent; expect(heading()).toBe(first); root.querySelector<HTMLElement>('[data-hw-calendar-action="next"]')!.click(); root.querySelectorAll<HTMLElement>('[data-hw-date]:not([data-outside])')[9]!.click(); expect(month).toHaveBeenCalledOnce();
      form.reset(); await settle(); expect(heading()).toBe(first); expect(month.mock.calls.slice(1)).toEqual([[reported]]); form.reset(); await settle(); expect(month).toHaveBeenCalledTimes(2); controller.destroy();
    }
  });
});

describe('date picker calendar switch', () => {
  const picker = (attrs = '') => mount(`<div class="hw-date-picker" data-hw-locale="en" data-hw-previous-label="Previous" data-hw-next-label="Next" data-hw-supported-range-label="Range" data-hw-invalid-message="Invalid" data-hw-unsupported-message="Unsupported" ${attrs}><input data-hw-date-input><button type="button" data-hw-date-trigger aria-label="Choose"></button><dialog data-hw-date-dialog aria-label="Choose"><div data-hw-date-calendar></div></dialog></div>`);
  it('[SWITCH-01] calendarSwitchable=false renders no switch and asks for none of its texts', () => {
    let root = picker('data-hw-calendar-switchable="false"'); let controller = createDatePicker(root); expect(root.querySelector('.hw-calendar-options, .hw-calendar-switch')).toBeNull();
    expect(warnings('calendarSystemLabel') + warnings('gregorianLabel') + warnings('hijriLabel')).toBe(0); controller.destroy();
    root = picker(); controller = createDatePicker(root, { calendarSwitchable: false }); expect(root.querySelector('.hw-calendar-switch')).toBeNull(); controller.destroy();
    controller = createDatePicker(root); expect(root.querySelector('.hw-calendar-switch')).not.toBeNull(); expect(warnings('calendarSystemLabel')).toBe(1); controller.destroy();
  });
});

describe('popover and menu panel', () => {
  const popover = (attrs = '') => mount(`<div class="hw-popover" ${attrs}><button type="button" data-hw-trigger>More</button><div class="hw-popover-panel" data-hw-panel role="region" aria-label="More" hidden>Text</div></div>`);
  it('[PANEL-01] align is written to data-align and removed with the controller', () => {
    const root = popover(); const controller = createPopover(root, { align: 'end' }); expect(root.dataset.align).toBe('end'); controller.destroy(); expect(root.hasAttribute('data-align')).toBe(false);
    const menu = mount('<div class="hw-menu"><button type="button" data-hw-trigger>More</button><div data-hw-panel role="menu" aria-label="More" hidden><button role="menuitem" type="button">Edit</button></div></div>');
    const menus = createMenu(menu, { align: 'end' }); expect(menu.dataset.align).toBe('end'); menus.destroy(); expect(menu.hasAttribute('data-align')).toBe(false);
  });
  it('[TRIGGER-08] a click focuses the trigger of a popup, so that Escape closes it in browsers that do not focus a clicked button', () => {
    const root = popover(); const controller = createPopover(root); const trigger = root.querySelector('button')!; expect(document.activeElement).toBe(document.body); trigger.click(); expect(document.activeElement).toBe(trigger); expect(controller.open).toBe(true);
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); expect(controller.open).toBe(false); expect(document.activeElement).toBe(trigger); controller.destroy();
    const menu = mount('<div class="hw-menu"><button type="button" data-hw-trigger>More</button><div data-hw-panel role="menu" aria-label="More" hidden><button role="menuitem" type="button">Edit</button></div></div>'); const menus = createMenu(menu); const more = menu.querySelector('button')!;
    more.click(); expect(document.activeElement!.getAttribute('role')).toBe('menuitem'); more.click(); expect(menus.open).toBe(false); expect(document.activeElement).toBe(more); menus.destroy();
  });
  it('[PANEL-02] an open panel beyond the viewport is shifted back; closing removes the shift', () => {
    const root = popover(); const panel = root.querySelector<HTMLElement>('[data-hw-panel]')!; const before = root.outerHTML;
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(320); panel.getBoundingClientRect = () => ({ width: 288 }) as DOMRect; panel.parentElement!.getBoundingClientRect = () => ({ left: 100, right: 180 }) as DOMRect;
    const controller = createPopover(root); expect(panel.hasAttribute('style')).toBe(false);
    controller.show(); expect(panel.style.getPropertyValue('--hw-panel-shift')).toBe('-76px');
    controller.close(); expect(panel.hasAttribute('style')).toBe(false); controller.show(); controller.destroy(); expect(panel.hasAttribute('style')).toBe(false); panel.hidden = true; expect(root.outerHTML).toBe(before);
  });
});

describe('required multiple toggle group', () => {
  const form = (attrs = 'data-hw-required="true" data-hw-required-message="Choose at least one channel."', pressed = 'false') => mount(`<form><div class="hw-toggle-group" data-hw-multiple="true" data-hw-name="channel" role="group" aria-label="Channels" ${attrs}><button type="button" data-hw-value="sms" aria-pressed="${pressed}">SMS</button><button type="button" data-hw-value="mail" aria-pressed="false">Email</button></div></form>`) as HTMLFormElement;
  const invalidInput = (root: HTMLFormElement) => [...root.elements].find(element => 'validity' in element && !(element as HTMLInputElement).validity.valid) as HTMLInputElement | undefined;
  it('[GROUP-01] an empty group blocks submission with the message, is aria-invalid after the attempt and valid again after a choice', () => {
    const root = form(); const group = root.querySelector<HTMLElement>('.hw-toggle-group')!; const controller = createToggleGroup(group);
    expect(root.checkValidity()).toBe(false); expect(invalidInput(root)!.validationMessage).toBe('Choose at least one channel.'); expect(group.getAttribute('aria-invalid')).toBe('true');
    group.querySelector<HTMLButtonElement>('[data-hw-value="mail"]')!.click(); expect(root.checkValidity()).toBe(true); expect(group.hasAttribute('aria-invalid')).toBe(false); expect(new FormData(root).getAll('channel')).toEqual(['mail']);
    controller.select('mail'); expect(group.hasAttribute('aria-invalid')).toBe(false); expect(root.checkValidity()).toBe(false); controller.destroy(); expect(root.checkValidity()).toBe(true); expect(group.hasAttribute('aria-invalid')).toBe(false);
  });
  it('[GROUP-02] a reset clears the failed state; the constraint input is no tab stop, has no name and hands focus to the first option', async () => {
    const root = form(); const group = root.querySelector<HTMLElement>('.hw-toggle-group')!; const controller = createToggleGroup(group); root.checkValidity(); const input = invalidInput(root)!;
    expect(input.tabIndex).toBe(-1); expect(input.getAttribute('aria-hidden')).toBe('true'); expect(input.name).toBe(''); input.focus(); expect(document.activeElement!.textContent).toBe('SMS');
    root.reset(); await settle(); expect(group.hasAttribute('aria-invalid')).toBe(false); expect(root.checkValidity()).toBe(false); controller.destroy();
  });
  it('[GROUP-03] a missing requiredMessage still blocks submission and warns; a disabled or optional group is not constrained', () => {
    let root = form('data-hw-required="true"'); let controller = createToggleGroup(root.querySelector<HTMLElement>('.hw-toggle-group')!); expect(root.checkValidity()).toBe(false); expect(warnings('requiredMessage')).toBe(1); controller.destroy();
    root = form('data-hw-required="true" data-hw-disabled="true" data-hw-required-message="Choose."'); controller = createToggleGroup(root.querySelector<HTMLElement>('.hw-toggle-group')!); expect(root.checkValidity()).toBe(true); controller.destroy();
    root = form(''); controller = createToggleGroup(root.querySelector<HTMLElement>('.hw-toggle-group')!); expect(root.checkValidity()).toBe(true); expect(root.querySelector('input[type="checkbox"]')).toBeNull(); controller.destroy();
  });
  it('[GROUP-04] a disabled option is not submitted, so it does not satisfy the group', () => {
    const root = form(undefined, 'true'); const group = root.querySelector<HTMLElement>('.hw-toggle-group')!; group.querySelector<HTMLButtonElement>('[data-hw-value="sms"]')!.disabled = true; const controller = createToggleGroup(group);
    expect(new FormData(root).getAll('channel')).toEqual([]); expect(root.checkValidity()).toBe(false); group.querySelector<HTMLButtonElement>('[data-hw-value="mail"]')!.click(); expect(root.checkValidity()).toBe(true); expect(new FormData(root).getAll('channel')).toEqual(['mail']);
    // A frozen group keeps its enabled value: aria-disabled comes from the group, not from the option.
    group.dataset.hwReadonly = 'true'; controller.destroy(); const frozen = createToggleGroup(group, { value: ['mail'] }); expect(new FormData(root).getAll('channel')).toEqual(['mail']); expect(root.checkValidity()).toBe(true); frozen.destroy();
  });
});

describe('events', () => {
  it('[EVENT-01] every on<Name> callback has an hw:change key of the same name', () => {
    const directory = join(process.cwd(), 'packages/vanilla/src'); const missing: string[] = [];
    const read = (file: string) => readFileSync(join(directory, file), 'utf8');
    for (const file of readdirSync(directory)) {
      const source = read(file);
      // A controller can report through the module it is built on: the choice groups, and NavigationDrawer on its dialog.
      const sources = [source, ...[...source.matchAll(/from '\.\/([\w-]+)\.js'/gu)].map(([, name]) => read(`${name}.ts`))].join('\n');
      for (const [, name] of source.matchAll(/options\.on([A-Z]\w*)\?\.\(/gu)) {
        const detail = `${name![0]!.toLowerCase()}${name!.slice(1).replace(/Change$/u, '')}`;
        if (![...sources.matchAll(/emit<[^>]+>\(\w+, ?([^;]*);/gu)].some(([, keys]) => new RegExp(`\\b${detail}\\b`, 'u').test(keys!))) missing.push(`${file}: ${detail}`);
      }
    }
    expect(missing).toEqual([]);
  });
  it('[EVENT-01] a search and a dismissal are reported under the name of their callback', () => {
    const field = mount('<div class="hw-search-field" data-hw-clear-label="Clear"><label>Search<input type="search" data-hw-search-input value=" permit "></label><button type="button" data-hw-search-clear></button></div>'); const list = details(field); const search = vi.fn();
    const controller = createSearchField(field, { onSearch: search }); key(field.querySelector('input')!, 'Enter'); expect(search.mock.calls).toEqual([['permit']]); expect(list).toEqual([{ search: 'permit' }]); controller.destroy();
    const region = mount('<div class="hw-toast-region" aria-label="Notices"><div class="hw-toast" data-hw-toast id="saved"><p>Saved</p><button type="button" data-hw-dismiss>Dismiss</button></div></div>'); const dismissals = details(region); const dismiss = vi.fn();
    const toasts = createToastRegion(region, { onDismiss: dismiss }); region.querySelector('button')!.click(); expect(dismiss.mock.calls).toEqual([['saved']]); expect(dismissals).toEqual([{ dismiss: 'saved' }]); toasts.destroy();
  });
  it('[EVENT-03] the tooltip controller shows and closes', () => {
    const root = mount('<span><button type="button" data-hw-tooltip-trigger>Save</button><span role="tooltip" hidden>Saves a draft</span></span>'); const controller = createTooltip(root); const tip = root.querySelector<HTMLElement>('[role=tooltip]')!;
    controller.show(); expect(tip.hidden).toBe(false); controller.close(); expect(tip.hidden).toBe(true); expect(controller).not.toHaveProperty('hide'); controller.destroy(); expectTypeOf<TooltipController>().not.toHaveProperty('hide');
  });
  it('[EVENT-04] every controller and options type has an exported name; the removed names are gone from the types', () => {
    expectTypeOf<MenuController>().toHaveProperty('open'); expectTypeOf<DrawerController>().toHaveProperty('show'); expectTypeOf<DrawerOptions>().toHaveProperty('onOpenChange'); expectTypeOf<ToastRegionController>().toHaveProperty('dismiss');
    expectTypeOf<RangeSliderController['value']>().toEqualTypeOf<[number, number]>(); expectTypeOf<RatingController['value']>().toEqualTypeOf<number>(); expectTypeOf<PinInputController['value']>().toEqualTypeOf<string>();
    expectTypeOf<TagInputController>().toHaveProperty('add'); expectTypeOf<MultiSelectController['value']>().toEqualTypeOf<string[]>(); expectTypeOf<DataTableController['sortKey']>().toEqualTypeOf<string>();
    expectTypeOf<CookieConsentOptions>().not.toHaveProperty('storageKey'); expectTypeOf<CarouselOptions>().not.toHaveProperty('onValueChange');
  });
  it('[CONSENT-06] cookie consent stores nothing', () => {
    const write = vi.spyOn(Storage.prototype, 'setItem'); const root = mount('<section><button type="button" data-hw-consent="accepted">Accept</button></section>'); const list = details(root);
    const controller = createCookieConsent(root); controller.choose('accepted'); expect(list).toEqual([{ consent: 'accepted' }, { open: false }]); expect(write).not.toHaveBeenCalled(); controller.destroy();
  });
});
