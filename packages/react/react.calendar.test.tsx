// Calendar, RangeCalendar and the calendar of DatePicker: what the four adapters share, then what only React has.
import { act, StrictMode, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { Calendar, DatePicker, Dialog, RangeCalendar } from './src/index.js';
import { calendarSuite } from '../core/test/fixtures/calendar-suite.js';
import type { SuiteOptions } from '../core/test/fixtures/calendar-suite.js';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const components = { Calendar, RangeCalendar, DatePicker } as unknown as Record<string, ComponentType<Record<string, unknown>>>;
let roots: Root[] = [], warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  resetTextWarnings(); warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')); } });
});
afterEach(async () => { for (const root of roots) await act(async () => root.unmount()); roots = []; document.body.replaceChildren(); warn.mockRestore(); });
function warnings() { const messages = (warn.mock.calls as unknown[][]).map(([message]) => String(message)).filter(message => message.startsWith('Hawiyah:')); warn.mockClear(); resetTextWarnings(); return messages; }
async function render(node: ReactNode) { const container = document.createElement('div'); document.body.append(container); const root = createRoot(container); roots.push(root); await act(async () => root.render(node)); return container; }

calendarSuite({
  holdsMonth: true,
  warnings,
  async mount(component, options) {
    const values: unknown[] = [], months: string[] = [], Component = components[component]!;
    let set!: (change: (held: SuiteOptions) => SuiteOptions) => void;
    function Page() {
      const [{ labelledBy, ...props }, setOptions] = useState(options); set = setOptions;
      const reports = { onValueChange: (value: unknown) => { values.push(value); if ('value' in props) set(held => ({ ...held, value })); }, ...(component !== 'DatePicker' && { onMonthChange: (month: string) => { months.push(month); if ('month' in props) set(held => ({ ...held, month })); } }) };
      return <>{labelledBy ? <h2 id={String(labelledBy)}>Visit</h2> : null}<form><Component {...props} {...reports} aria-labelledby={labelledBy} /></form></>;
    }
    const container = await render(<Page />);
    return { form: container.querySelector('form')!, values, months, act: run => act(async () => { await run(); }), update: next => act(async () => set(held => ({ ...held, ...next }))) };
  },
});

const texts = { locale: 'en-GB', label: 'Date', previousLabel: 'Previous month', nextLabel: 'Next month' };
describe('React', () => {
  it('[CALENDAR-10][RANGE-CALENDAR-03] renders the same on the server and takes it over without an error', async () => {
    const node = <StrictMode><form>
      <Calendar {...texts} monthLabel="Month" yearLabel="Year" defaultValue="2026-10-28" visibleMonths={2} disabledWeekdays={[5]} unavailableMessage="{date} is taken." renderDay={day => day.label} footer="Legend" name="day" />
      <RangeCalendar {...texts} startMessage="Choose the last day." defaultValue={['2026-10-28', '2026-11-02']} startName="from" endName="to" loading loadingMessage="Looking for free days." />
    </form></StrictMode>;
    const container = document.createElement('div'); document.body.append(container); container.innerHTML = renderToString(node);
    expect(container.querySelectorAll('.hw-calendar-message')).toHaveLength(2); expect(container.querySelector('.hw-calendar-message')!.innerHTML).toBe('');
    const recovered = vi.fn(), error = vi.spyOn(console, 'error').mockImplementation(() => undefined), before = container.innerHTML;
    await act(async () => { roots.push(hydrateRoot(container, node, { onRecoverableError: recovered })); });
    expect(recovered).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); error.mockRestore();
    expect(container.innerHTML).toBe(before); expect(warnings()).toEqual([]);
  });
  it('[RANGE-CALENDAR-06] leaves a Dialog open while Escape ends the choice', async () => {
    const closed = vi.fn();
    const container = await render(<Dialog title="Stay" closeLabel="Close" open onOpenChange={closed} trigger={<button type="button">Open</button>}><RangeCalendar {...texts} startMessage="Choose the last day." defaultValue={['2026-10-12', '2026-10-14']} /></Dialog>);
    const day = container.querySelector<HTMLButtonElement>('[data-date="2026-10-20"]')!, escape = async () => { const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); await act(async () => { document.activeElement!.dispatchEvent(event); }); return event.defaultPrevented; };
    await act(async () => day.click()); expect(await escape()).toBe(true); expect(closed).not.toHaveBeenCalled(); expect(container.querySelector('[data-range=start] button')!.getAttribute('data-date')).toBe('2026-10-12');
  });
  it('[CALENDAR-12] opens where the application holds the month, and shows nothing the application refuses', async () => {
    const container = await render(<Calendar {...texts} month="2026-03-01" />), next = container.querySelector<HTMLButtonElement>('.hw-calendar-next')!;
    await act(async () => next.click()); expect(container.querySelector('h3')!.textContent).toBe('March 2026');
  });
});
