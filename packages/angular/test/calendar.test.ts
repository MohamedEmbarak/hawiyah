// Calendar, RangeCalendar and the calendar of DatePicker: what the four adapters share, then what only Angular has.
import { missingTextWarnings } from './fixtures/texts';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetTextWarnings } from '@hawiyah/core';
import { HwCalendarComponent, HwRangeCalendarComponent } from '@hawiyah/angular';
import { calendarSuite } from '../../core/test/fixtures/calendar-suite.js';
import type { SuiteOptions } from '../../core/test/fixtures/calendar-suite.js';
import { page } from './fixtures/page';

beforeAll(() => {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value(this: HTMLDialogElement) { if (!this.open) return; this.open = false; this.dispatchEvent(new Event('close')); } });
});
let list: string[] = [];
beforeEach(() => { list = missingTextWarnings(); });
afterEach(() => { TestBed.resetTestingModule(); document.body.replaceChildren(); });
function warnings() { const messages = [...list]; list.length = 0; resetTextWarnings(); return messages; }

calendarSuite({
  holdsMonth: true,
  warnings,
  async mount(component, options) {
    const { labelledBy, footer, renderDay, defaultValue, defaultMonth, ...given } = options, values: unknown[] = [], months: string[] = [], tag = component.replace(/\B[A-Z]/gu, '-$&').toLowerCase();
    // The last two can be given later.
    const state: SuiteOptions = { disabled: false, max: undefined, ...given, ...('defaultValue' in options && { value: defaultValue }), ...('defaultMonth' in options && { month: defaultMonth }) };
    const inputs = Object.keys(state).map(name => `[${name}]="o['${name}']"`).join(' ');
    const host = page(`${labelledBy ? `<h2 id="${String(labelledBy)}">Visit</h2>` : ''}<form><hw-${tag} ${inputs}${labelledBy ? ` aria-labelledby="${String(labelledBy)}"` : ''}${renderDay ? ' [dayTemplate]="day"' : ''} (valueChange)="take($event)" ${component === 'DatePicker' ? '' : '(monthChange)="turn($event)"'}>${footer ? '<span hwCalendarFooter>{{ footer }}</span>' : ''}</hw-${tag}></form><ng-template #day let-day>{{ renderDay(day) }}</ng-template>`, {
      o: state, footer, renderDay,
      take(value: unknown) { values.push(value); if ('value' in options) host.state.o['value'] = value; },
      turn(month: string) { months.push(month); if ('month' in options) host.state.o['month'] = month; },
    });
    const settle = async () => { host.update(); await Promise.resolve(); await Promise.resolve(); host.update(); };
    await settle();
    return { form: host.root.querySelector('form')!, values, months, async act(run) { await run(); await settle(); }, async update(next) { host.update({ o: { ...host.state.o, ...next } }); await settle(); } };
  },
});

const texts = 'locale="en-GB" label="Date" previousLabel="Previous month" nextLabel="Next month"';
const day = (root: Element, date: string) => root.querySelector<HTMLButtonElement>(`[data-date="${date}"]`)!;
describe('Angular', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-20T09:00:00Z') }); }); afterEach(() => { vi.useRealTimers(); });

  it('[CALENDAR-14] keeps the tab stop where the focus was when another input changes', () => {
    const host = page(`<hw-calendar ${texts} value="2026-10-15" [weekStartsOn]="first" /><button type="button"></button>`, { first: 0 });
    day(host.root, '2026-10-15').focus(); day(host.root, '2026-10-15').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); host.update();
    host.root.querySelector<HTMLButtonElement>('hw-calendar + button')!.focus(); host.update({ first: 1 }); expect(host.root.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]')!.dataset['date']).toBe('2026-10-16');
  });
  it('[RANGE-CALENDAR-04] works with a form control: it is touched when the focus leaves and changes once for a range', () => {
    class Host { readonly stay = new FormControl<[string, string]>(['', ''], { nonNullable: true }); }
    Component({ standalone: true, imports: [HwRangeCalendarComponent, ReactiveFormsModule], template: `<hw-range-calendar ${texts} startMessage="Choose the last day." [formControl]="stay" />` })(Host);
    const fixture = TestBed.createComponent(Host), root = fixture.nativeElement as HTMLElement, { stay } = fixture.componentInstance, changed = vi.fn(); stay.valueChanges.subscribe(changed); document.body.append(root); fixture.detectChanges();
    day(root, '2026-10-20').click(); fixture.detectChanges(); expect(changed).not.toHaveBeenCalled(); day(root, '2026-10-22').click(); fixture.detectChanges(); expect(changed).toHaveBeenCalledExactlyOnceWith(['2026-10-20', '2026-10-22']); expect(stay.value).toEqual(['2026-10-20', '2026-10-22']);
    stay.setValue(['2026-10-01', '2026-10-02']); fixture.detectChanges(); expect(root.querySelector('[data-range=start] button')).toBe(day(root, '2026-10-01'));
    stay.reset(); fixture.detectChanges(); expect(root.querySelector('[aria-selected=true]')).toBeNull(); stay.disable(); fixture.detectChanges(); expect([...root.querySelectorAll<HTMLButtonElement>('.hw-calendar-day')].every(day => day.disabled)).toBe(true);
  });
  it('[RANGE-CALENDAR-06] leaves a dialog open while Escape ends the choice', () => {
    const closed = vi.fn(), host = page(`<hw-dialog title="Stay" closeLabel="Close" [open]="true" (openChange)="closed($event)"><hw-range-calendar ${texts} startMessage="Choose the last day." [value]="stay" /></hw-dialog>`, { stay: ['2026-10-12', '2026-10-14'], closed });
    day(host.root, '2026-10-20').click(); host.update(); const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); document.activeElement!.dispatchEvent(event); host.update();
    expect(event.defaultPrevented).toBe(true); expect(closed).not.toHaveBeenCalled(); expect(host.root.querySelector('[data-range=start] button')).toBe(day(host.root, '2026-10-12'));
  });
  it('[CALENDAR-10] can be reached by its exported name', () => {
    const host = page(`<hw-calendar #one="hwCalendar" ${texts} /><hw-range-calendar #two="hwRangeCalendar" ${texts} startMessage="Choose the last day." /><button type="button" (click)="keep(one, two)"></button>`, { found: [] as unknown[], keep(...found: unknown[]) { this.found = found; } });
    host.root.querySelector<HTMLButtonElement>(':scope > button')!.click(); expect(host.state.found[0]).toBeInstanceOf(HwCalendarComponent); expect(host.state.found[1]).toBeInstanceOf(HwRangeCalendarComponent);
  });
});
