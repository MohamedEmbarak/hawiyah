// @vitest-environment jsdom
// Calendar, RangeCalendar and the calendar of DatePicker: what the four adapters share, then what only markup has.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatCalendarDate, resetTextWarnings } from '@hawiyah/core';
import { createCalendar, createDatePicker, createDialog, createRangeCalendar, enhance } from '../src/index.js';
import { calendarSuite } from '../../core/test/fixtures/calendar-suite.js';
import type { SuiteOptions } from '../../core/test/fixtures/calendar-suite.js';

let warn: ReturnType<typeof vi.spyOn>, destroy: Array<() => void> = [];
beforeEach(() => {
  resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { if (!this.open) return; this.open = false; this.dispatchEvent(new Event('close')); } });
});
afterEach(() => { for (const end of destroy) end(); destroy = []; document.body.innerHTML = ''; warn.mockRestore(); });
function warnings() { const messages = (warn.mock.calls as unknown[][]).map(([message]) => String(message)); warn.mockClear(); resetTextWarnings(); return messages; }
const settle = async () => { for (let turn = 0; turn < 4; turn += 1) await Promise.resolve(); };
const full = (date: string) => formatCalendarDate(date, { locale: 'en-GB', calendar: 'gregory', dateStyle: 'full' });

/** Options that an application changes in the markup, by the attribute that holds them. */
const attributes: Record<string, string> = { min: 'data-hw-min', max: 'data-hw-max', disabled: 'data-hw-disabled', readOnly: 'data-hw-readonly', disabledDates: 'data-hw-disabled-dates', disabledWeekdays: 'data-hw-disabled-weekdays' };
const written = (value: unknown) => Array.isArray(value) ? value.join(' ') : String(value);
calendarSuite({
  holdsMonth: false,
  warnings,
  async mount(component, options) {
    const { labelledBy, value: bound, defaultValue, footer, defaultMonth, month = defaultMonth, ...given } = options, value = bound ?? defaultValue;
    const foot = footer ? `<div data-hw-calendar-footer>${String(footer)}</div>` : '', picker = component === 'DatePicker';
    document.body.insertAdjacentHTML('beforeend', `<div>${labelledBy ? `<h2 id="${String(labelledBy)}">Visit</h2>` : ''}<form>${picker
      ? `<div class="hw-field hw-date-picker"><label class="hw-label">Visit<input class="hw-input" type="text" data-hw-date-input value="${String(value ?? '')}"></label><button type="button" data-hw-date-trigger></button><dialog class="hw-dialog" data-hw-date-dialog><button type="button" data-hw-date-close>Close</button><div class="hw-calendar" data-hw-date-calendar>${foot}</div></dialog></div>`
      : `<section class="hw-calendar${component === 'RangeCalendar' ? ' hw-range-calendar' : ''}"${labelledBy ? ` aria-labelledby="${String(labelledBy)}"` : ''}>${foot}</section>`}</form></div>`);
    const form = document.body.lastElementChild!.querySelector('form')!, root = form.firstElementChild as HTMLElement, own: SuiteOptions = {}, values: unknown[] = [], months: string[] = [], events: unknown[] = [];
    const write = (name: string, value: unknown) => {
      const limited = picker && (name === 'min' || name === 'max') ? root.querySelector('input')! : root, attribute = limited === root ? attributes[name]! : name;
      if (value === undefined) limited.removeAttribute(attribute); else limited.setAttribute(attribute, written(value));
    };
    for (const [name, value] of Object.entries(given)) if (name in attributes) write(name, value); else own[name] = value;
    root.addEventListener('hw:change', event => { const { detail } = event as CustomEvent<{ value?: unknown }>; if ('value' in detail) events.push(detail.value); });
    const create = { Calendar: createCalendar, RangeCalendar: createRangeCalendar, DatePicker: createDatePicker }[component] as (root: HTMLElement, options: SuiteOptions) => { destroy(): void; setValue(value: unknown): void; setMonth(month: string): void; setCalendar(calendar: string): void; setLoading(loading: boolean): void };
    const controller = create(root, { ...own, ...(picker ? {} : { value, month }), onValueChange: (value: unknown) => { values.push(value); expect(events.at(-1)).toEqual(value); }, onMonthChange: (month: string) => months.push(month) }); destroy.push(() => { expect(events).toEqual(values); controller.destroy(); });
    const change: Record<string, (value: never) => void> = { value: controller.setValue, month: controller.setMonth, calendar: controller.setCalendar, loading: controller.setLoading };
    await settle();
    return { form, values, months, async act(run) { await run(); await settle(); }, async update(next) { for (const [name, value] of Object.entries(next)) if (name in change) change[name]!(value as never); else write(name, value); await settle(); } };
  },
});

const texts = 'data-hw-locale="en-GB" data-hw-label="Date" data-hw-previous-label="Previous month" data-hw-next-label="Next month"';
describe('markup', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-20T09:00:00Z') }); }); afterEach(() => { vi.useRealTimers(); });
  function mount(markup: string) { document.body.innerHTML = markup; return document.body.firstElementChild as HTMLElement; }
  const day = (root: ParentNode, date: string) => root.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)!, status = (root: ParentNode) => root.querySelector('.hw-calendar-message')!.textContent;

  it('[CALENDAR-10] reads every option from the markup of the calendar', () => {
    const root = mount(`<div class="hw-calendar" data-hw="calendar" ${texts} data-hw-value="2026-10-15" data-hw-name="visit" data-hw-visible-months="2" data-hw-weekday-format="narrow" data-hw-month-label="Month" data-hw-year-label="Year" data-hw-disabled-dates="2026-10-16  2026-10-17" data-hw-disabled-weekdays="0" data-hw-unavailable-message="{date} is taken." data-hw-selected-message="{date} is chosen." data-hw-loading-message="Looking."><p data-hw-calendar-footer>Legend</p></div>`);
    destroy.push(enhance(root));
    expect(root.getAttribute('role')).toBe('region'); expect(root.dataset.months).toBe('2'); expect(root.querySelectorAll('select')).toHaveLength(2); expect(root.querySelector('.hw-calendar-weekday')!.textContent).toBe('S');
    expect([...root.querySelectorAll<HTMLElement>('.hw-calendar-day[aria-disabled]')].slice(0, 4).map(day => day.dataset.date)).toEqual(['2026-10-04', '2026-10-11', '2026-10-16', '2026-10-17']);
    day(root, '2026-10-16').click(); expect(status(root)).toBe(`${full('2026-10-16')} is taken.`); day(root, '2026-10-20').click(); expect(status(root)).toBe(`${full('2026-10-20')} is chosen.`);
    expect(root.querySelector('[data-hw-calendar-footer]')!.className).toBe('hw-calendar-footer'); expect(root.querySelector('.hw-calendar-message')!.nextElementSibling).toBe(root.querySelector('[data-hw-calendar-footer]'));
    expect(warnings()).toEqual([]);
  });
  it('[CALENDAR-20] follows data-hw-loading, and the controller decides once it was asked', async () => {
    const root = mount(`<section class="hw-calendar" ${texts} data-hw-loading="true" data-hw-loading-message="Looking."></section>`), controller = createCalendar(root); destroy.push(() => controller.destroy());
    const busy = () => root.querySelector('table')!.getAttribute('aria-busy');
    expect([busy(), status(root)]).toEqual(['true', 'Looking.']); root.dataset.hwLoading = 'false'; await settle(); expect([busy(), status(root)]).toEqual([null, '']);
    controller.setLoading(true); expect([busy(), status(root)]).toEqual(['true', 'Looking.']); controller.setLoading(false); root.dataset.hwLoading = 'true'; await settle(); expect(busy()).toBeNull();
  });
  it('[RANGE-CALENDAR-03] reads every option of the range from the markup, reports it in one event and gives the markup back', async () => {
    const root = mount(`<section class="hw-calendar hw-range-calendar" data-hw="range-calendar" ${texts} data-hw-start="2026-10-12" data-hw-end="2026-10-14" data-hw-start-name="from" data-hw-end-name="to" data-hw-start-message="Choose the last day." data-hw-selected-message="{start} to {end}." data-hw-min-days="2" data-hw-max-days="4" data-hw-allow-unavailable="true" data-hw-disabled-dates="2026-10-21" data-hw-unavailable-message="Not {date}."></section>`), before = root.outerHTML, changes: unknown[] = [];
    root.addEventListener('hw:change', event => changes.push((event as CustomEvent).detail)); const end = enhance(root);
    expect([...root.querySelectorAll('input')].map(input => [input.name, input.value])).toEqual([['from', '2026-10-12'], ['to', '2026-10-14']]);
    day(root, '2026-10-20').click(); expect(status(root)).toBe('Choose the last day.'); day(root, '2026-10-24').click(); expect(status(root)).toBe(`Not ${full('2026-10-24')}.`); expect(changes).toEqual([]);
    day(root, '2026-10-22').click(); expect(changes).toEqual([{ value: ['2026-10-20', '2026-10-22'] }]); expect(status(root)).toBe(`${full('2026-10-20')} to ${full('2026-10-22')}.`);
    end(); expect(root.outerHTML).toBe(before); const again = enhance(root); expect(root.querySelectorAll('.hw-calendar-month')).toHaveLength(2); again(); expect(root.outerHTML).toBe(before); expect(warnings()).toEqual([]);
  });
  it('[RANGE-CALENDAR-04] writes, pages and focuses by the controller and says nothing about it', async () => {
    const root = mount(`<section class="hw-calendar hw-range-calendar" ${texts} data-hw-start-message="Choose the last day."></section>`), changed = vi.fn(), controller = createRangeCalendar(root, { onValueChange: changed }); destroy.push(() => controller.destroy());
    expect(controller.value).toEqual(['', '']); controller.setValue(['2027-01-04', '2027-01-06']); expect(controller.value).toEqual(['2027-01-04', '2027-01-06']); expect(controller.month).toBe('2027-01-04'); expect(changed).not.toHaveBeenCalled();
    controller.focus(); expect(document.activeElement).toBe(day(root, '2027-01-04')); controller.setValue(['2027-02-31', '']); expect(controller.value).toEqual(['2027-01-04', '2027-01-06']);
    // A choice under way ends with a value of the application.
    day(root, '2027-01-20').click(); controller.setValue(['', '']); expect(status(root)).toBe(''); expect(root.querySelector('[aria-selected=true]')).toBeNull();
  });
  it('[RANGE-CALENDAR-06] leaves a dialog open while Escape ends the choice', () => {
    const root = mount(`<dialog class="hw-dialog" aria-label="Stay"><section class="hw-calendar hw-range-calendar" ${texts} data-hw-start="2026-10-12" data-hw-end="2026-10-14" data-hw-start-message="Choose the last day."></section></dialog>`) as HTMLDialogElement;
    const dialog = createDialog(root), controller = createRangeCalendar(root.querySelector('section')!); destroy.push(() => { controller.destroy(); dialog.destroy(); }); dialog.show();
    const escape = () => { const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); document.activeElement!.dispatchEvent(event); return event.defaultPrevented; };
    day(root, '2026-10-20').click(); expect(escape()).toBe(true); expect(root.open).toBe(true); expect(root.querySelector('[data-range=start] button')).toBe(day(root, '2026-10-12')); expect(escape()).toBe(false);
  });
  it('[CALENDAR-17] takes elements of the application below the number of a day', () => {
    const root = mount(`<section class="hw-calendar" ${texts} data-hw-value="2026-10-15"></section>`), controller = createCalendar(root, { renderDay: ({ value }) => { const mark = document.createElement('b'); mark.textContent = value.slice(8); return mark; } }); destroy.push(() => controller.destroy());
    expect(day(root, '2026-10-15').querySelector('.hw-calendar-day-content')!.innerHTML).toBe('<b>15</b>');
  });
  it('[CALENDAR-10] writes nothing about a day that stays as it is', async () => {
    const root = mount(`<section class="hw-calendar" ${texts} data-hw-value="2026-10-15"></section>`), controller = createCalendar(root); destroy.push(() => controller.destroy());
    const records: MutationRecord[] = [], observer = new MutationObserver(list => records.push(...list)); observer.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
    controller.select('2026-10-16'); await settle(); observer.disconnect();
    const touched = new Set(records.map(({ target }) => (target as Element).closest('td')?.querySelector<HTMLElement>('button')?.dataset.date ?? (target as Element).className)); expect([...touched].sort()).toEqual(['2026-10-15', '2026-10-16']);
  });
});
