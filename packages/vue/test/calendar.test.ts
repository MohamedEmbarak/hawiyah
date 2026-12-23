// Calendar, RangeCalendar and the calendar of DatePicker: what the four adapters share, then what only Vue has.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, createSSRApp, h, nextTick, reactive, type App, type Component } from 'vue';
import { renderToString } from '@vue/server-renderer';
import { resetTextWarnings } from '@hawiyah/core';
import type { CalendarDayState } from '@hawiyah/core';
import { Calendar, DatePicker, Dialog, RangeCalendar } from '../src/index.js';
import { calendarSuite } from '../../core/test/fixtures/calendar-suite.js';
import type { SuiteOptions } from '../../core/test/fixtures/calendar-suite.js';

const components = { Calendar, RangeCalendar, DatePicker } as unknown as Record<string, Component>;
let apps: App[] = [], warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')); } });
});
afterEach(() => { for (const app of apps) app.unmount(); apps = []; document.body.replaceChildren(); warn.mockRestore(); });
/** Every warning counts: Vue itself warns about a prop or an event that a component does not declare. */
function warnings() { const messages = (warn.mock.calls as unknown[][]).map(([message]) => String(message)); warn.mockClear(); resetTextWarnings(); return messages; }
const settle = async () => { await Promise.resolve(); await nextTick(); await nextTick(); await nextTick(); };
function show(render: () => unknown) { const container = document.createElement('div'); document.body.append(container); const app = createApp({ render: render as never }); apps.push(app); app.mount(container); return container; }

calendarSuite({
  holdsMonth: true,
  warnings,
  async mount(component, options) {
    const values: unknown[] = [], months: string[] = [], held = reactive<SuiteOptions>({ ...options });
    const container = show(() => {
      const { labelledBy, value, readOnly, renderDay, footer, ...props } = held;
      return [labelledBy ? h('h2', { id: labelledBy }, 'Visit') : null, h('form', [h(components[component]!, {
        ...props, ...('value' in held && { modelValue: value }), readonly: readOnly, ...(labelledBy ? { 'aria-labelledby': labelledBy } : {}),
        'onUpdate:modelValue': (value: unknown) => { values.push(value); if ('value' in held) held.value = value; },
        ...(component !== 'DatePicker' && { 'onUpdate:month': (month: string) => { months.push(month); if ('month' in held) held.month = month; } }),
      }, { ...(renderDay ? { day: ({ day }: { day: CalendarDayState }) => (renderDay as (day: CalendarDayState) => string)(day) } : {}), ...(footer ? { footer: () => footer } : {}) })])];
    });
    await settle();
    return { form: container.querySelector('form')!, values, months, act: async run => { await run(); await settle(); }, update: async next => { Object.assign(held, next); await settle(); } };
  },
});

const texts = { locale: 'en-GB', label: 'Date', previousLabel: 'Previous month', nextLabel: 'Next month' };
describe('Vue', () => {
  it('[CALENDAR-10][RANGE-CALENDAR-03] renders the same on the server and takes it over without an error', async () => {
    const render = () => h('form', [
      h(Calendar, { ...texts, monthLabel: 'Month', yearLabel: 'Year', defaultValue: '2026-10-28', visibleMonths: 2, disabledWeekdays: [5], unavailableMessage: '{date} is taken.', name: 'day' }, { day: ({ day }: { day: CalendarDayState }) => day.label, footer: () => 'Legend' }),
      h(RangeCalendar, { ...texts, startMessage: 'Choose the last day.', defaultValue: ['2026-10-28', '2026-11-02'], startName: 'from', endName: 'to', loading: true, loadingMessage: 'Looking for free days.' }),
    ]);
    const container = document.createElement('div'); document.body.append(container); container.innerHTML = await renderToString(createSSRApp({ render }));
    expect(container.querySelectorAll('.hw-calendar-message')).toHaveLength(2); expect(container.querySelector('.hw-calendar-message')!.textContent).toBe('');
    const error = vi.spyOn(console, 'error').mockImplementation(() => {}), days = container.querySelectorAll('.hw-calendar-day').length;
    const app = createSSRApp({ render }); apps.push(app); app.mount(container); await settle();
    expect(error).not.toHaveBeenCalled(); error.mockRestore(); expect(warnings()).toEqual([]); expect(container.querySelectorAll('.hw-calendar-day')).toHaveLength(days);
  });
  it('[RANGE-CALENDAR-06] leaves a Dialog open while Escape ends the choice', async () => {
    const closed = vi.fn();
    const container = show(() => h(Dialog, { title: 'Stay', closeLabel: 'Close', open: true, 'onUpdate:open': closed }, () => h(RangeCalendar, { ...texts, startMessage: 'Choose the last day.', defaultValue: ['2026-10-12', '2026-10-14'] }))); await settle();
    const escape = async () => { const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); document.activeElement!.dispatchEvent(event); await settle(); return event.defaultPrevented; };
    container.ownerDocument.querySelector<HTMLButtonElement>('[data-date="2026-10-20"]')!.click(); await settle(); expect(await escape()).toBe(true); expect(closed).not.toHaveBeenCalled();
    expect(document.querySelector('[data-range=start] button')!.getAttribute('data-date')).toBe('2026-10-12');
  });
  it('[CALENDAR-12] opens where the application holds the month, and shows nothing the application refuses', async () => {
    const container = show(() => h(Calendar, { ...texts, month: '2026-03-01' })); container.querySelector<HTMLButtonElement>('.hw-calendar-next')!.click(); await settle();
    expect(container.querySelector('h3')!.textContent).toBe('March 2026');
  });
  it('[CALENDAR-11] puts a select back when the application keeps its month', async () => {
    const container = show(() => h(Calendar, { ...texts, month: '2026-03-01', monthLabel: 'Month', yearLabel: 'Year' })), select = container.querySelector<HTMLSelectElement>('.hw-calendar-month-select')!;
    select.value = '2026-05-01'; select.dispatchEvent(new Event('change')); await settle(); expect(select.selectedOptions[0]!.text).toBe('March');
  });
});
