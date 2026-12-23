// What Calendar, RangeCalendar and the calendar of DatePicker do in every adapter. The test file of an adapter gives a
// `mount` for its own components, so one text describes them and the four adapters are held to the same words, markup,
// reports and focus. Dates lie around 20 October 2026, a Tuesday, which is today in these tests.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatCalendarDate } from '@hawiyah/core';
import type { CalendarDayState } from '@hawiyah/core';

/** Options by the names that the adapters share. `renderDay` returns a text, and `labelledBy` is the id of a heading that
 * stands before the form. With `value` the application takes every value back; `defaultValue` leaves it to the calendar. */
export type SuiteOptions = Record<string, unknown>;
export interface SuitePage {
  /** The form around the component. */
  readonly form: HTMLFormElement;
  /** Values and months that were reported, in order. */
  readonly values: unknown[];
  readonly months: string[];
  /** Runs something and lets the adapter render. */
  act(run: () => unknown): Promise<void>;
  /** Gives the component other options. */
  update(options: SuiteOptions): Promise<void>;
}
export interface SuiteAdapter {
  mount(component: 'Calendar' | 'RangeCalendar' | 'DatePicker', options: SuiteOptions): Promise<SuitePage>;
  /** The development warnings since the last call. */
  warnings(): string[];
  /** The application can hold the month, as in the three frameworks. */
  holdsMonth: boolean;
}

const texts = { locale: 'en-GB', label: 'Date', previousLabel: 'Previous month', nextLabel: 'Next month' };
const hijri = { calendar: 'islamic-umalqura', supportedRangeLabel: 'Supported dates', unsupportedMessage: 'Not in this calendar.' };
const selects = { monthLabel: 'Month', yearLabel: 'Year' };
const pickerTexts = { calendarLabel: 'Choose a date', openLabel: 'Open calendar', closeLabel: 'Close', calendarSystemLabel: 'Calendar system', gregorianLabel: 'Gregorian', hijriLabel: 'Hijri', supportedRangeLabel: 'Supported dates', unsupportedMessage: 'Not in this calendar.', invalidMessage: 'Enter a date.' };
const unavailableMessage = '{date} is taken.', startMessage = 'Choose the last day.';
/** The full date, which is the name of a day and `{date}` in a text about it. */
const full = (date: string) => formatCalendarDate(date, { locale: 'en-GB', calendar: 'gregory', dateStyle: 'full' });
const range = (days: readonly HTMLElement[]) => days.map(day => `${day.dataset.date!.slice(5)} ${day.parentElement!.dataset.range ?? day.parentElement!.dataset.preview}`);

/** The markup without what an adapter keeps for itself: attributes by name, the element of an Angular icon as a span, no
 * anchors of a framework, and `ID` for the id of the calendar. Of the days only those in `dates` stay. */
function outline(element: Element, id = '\u0000', dates: readonly string[] = []): string {
  const own = /^(?:data-hw(?:-.*)?|data-v-.*|ng.*|_ng.*|class|name)$/u;
  const print = (node: Node): string => {
    if (node.nodeType === 3) return node.textContent!;
    if (node.nodeType !== 1) return '';
    const element = node as Element, tag = element.localName === 'hw-icon' ? 'span' : element.localName;
    if (tag === 'td' && !dates.includes(element.querySelector<HTMLElement>('[data-date]')?.dataset.date ?? '')) return '';
    if (tag === 'tr' && element.parentElement!.localName === 'tbody') return [...element.childNodes].map(print).join('');
    const classes = [...element.classList].filter(name => name.startsWith('hw-')).sort().join(' ');
    const attributes = [...element.attributes].filter(({ name }) => !own.test(name) && !(element.localName === 'hw-icon' && name === 'name')).map(({ name, value }) => ` ${name}="${value.replaceAll(id, 'ID')}"`);
    if (classes) attributes.push(` class="${classes}"`);
    if (element.hasAttribute('name')) attributes.push(` name="${element.getAttribute('name')}"`);
    return `<${tag}${attributes.sort().join('')}>${[...element.childNodes].map(print).join('')}</${tag}>`;
  };
  return print(element);
}
const monthButton = (way: 'prev' | 'next', name: string, icon: string) => `<button aria-label="${name}" class="hw-button hw-calendar-${way}" data-size="md" data-variant="ghost" type="button"><span aria-hidden="true" class="hw-icon" data-directional="true" data-icon="${icon}" data-size="md"></span></button>`;
const weekdays = [['Sun', 'Sunday'], ['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday'], ['Fri', 'Friday'], ['Sat', 'Saturday']]
  .map(([short, long]) => `<th scope="col"><span aria-hidden="true" class="hw-calendar-weekday">${short}</span><span class="hw-sr-only">${long}</span></th>`).join('');
const monthMarkup = (id: string, label: string, table: string, days: string, controls: [string, string] = ['', '']) => `<div class="hw-calendar-month"><header class="hw-calendar-header">${controls[0]}<div class="hw-calendar-heading"><h3 aria-atomic="true" aria-live="polite" id="${id}">${label}</h3></div>${controls[1]}</header><table aria-labelledby="${id}"${table} class="hw-calendar-grid" role="grid"><thead><tr>${weekdays}</tr></thead><tbody>${days}</tbody></table></div>`;
const controls: [string, string] = [monthButton('prev', 'Previous month', 'arrow-left-01'), monthButton('next', 'Next month', 'arrow-right-01')];

export function calendarSuite(adapter: SuiteAdapter): void {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-20T09:00:00Z') }); });
  afterEach(() => { vi.useRealTimers(); document.head.querySelector('#one-month')?.remove(); });

  /** Mounts a component and gives the questions the tests ask. */
  async function open(component: 'Calendar' | 'RangeCalendar' | 'DatePicker', options: SuiteOptions = {}) {
    const page = await adapter.mount(component, { ...texts, ...(component === 'RangeCalendar' && { startMessage }), ...(component === 'DatePicker' && pickerTexts), ...options });
    const root = () => page.form.querySelector<HTMLElement>('.hw-calendar')!;
    const all = <Found extends HTMLElement = HTMLElement>(selector: string) => [...root().querySelectorAll<Found>(selector)];
    const day = (date: string) => all<HTMLButtonElement>(`[data-date="${date}"]`)[0]!;
    const active = () => document.activeElement as HTMLElement;
    return {
      ...page, root, all, day, active,
      one: <Found extends HTMLElement = HTMLElement>(selector: string) => all<Found>(selector)[0]!,
      /** The date of the day that has the focus, and of the days in the tab order. */
      focused: () => active().dataset.date, stops: () => all('.hw-calendar-day[tabindex="0"]').map(day => day.dataset.date),
      headings: () => all('.hw-calendar-heading [aria-live]').map(heading => heading.textContent),
      message: () => all('.hw-calendar-message')[0]!.textContent,
      focus: (date: string) => page.act(() => day(date).focus()),
      /** A press, which gives a button the focus. Safari does not, and `choose` leaves it to the calendar. */
      click: (element: HTMLElement) => page.act(() => { element.focus(); element.click(); }),
      choose: (date: string) => page.act(() => day(date).click()),
      /** Presses a key where the focus is, and tells whether the calendar took it. */
      async key(key: string, init: KeyboardEventInit = {}) { const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }); await page.act(() => active().dispatchEvent(event)); return event.defaultPrevented; },
      /** Chooses in one of the selects, as the reader does. */
      async pick(select: HTMLSelectElement, label: string) { select.focus(); await page.act(() => { select.value = [...select.options].find(option => option.text === label)!.value; select.dispatchEvent(new Event('change', { bubbles: true })); }); },
      submitted: () => [...new FormData(page.form)].map(([name, value]) => `${name}=${String(value)}`),
      async reset() { await page.act(async () => { page.form.reset(); await Promise.resolve(); await Promise.resolve(); }); },
    };
  }

  describe('Calendar', () => {
    it('[CALENDAR-10] has one markup: the months in an application region, then the status, then the hidden input', async () => {
      const view = await open('Calendar', { value: '2026-10-15', name: 'visit' }), id = view.root().id;
      const day = (date: string, more = '', state = '', selected = false) => `<td aria-selected="${selected}" role="gridcell"><button${state} aria-label="${full(date)}" class="hw-calendar-day" data-date="${date}"${more} tabindex="${selected ? 0 : -1}" type="button">${Number(date.slice(8))}</button></td>`;
      expect(id).not.toBe('');
      expect(outline(view.root(), id, ['2026-09-27', '2026-10-15', '2026-10-20'])).toBe('<section aria-label="Date" class="hw-calendar" data-calendar="gregory" data-months="1" id="ID">'
        + '<div aria-labelledby="ID ID-month" class="hw-calendar-months" role="application">'
        + monthMarkup('ID-month', 'October 2026', '', day('2026-09-27', ' data-outside="true"') + day('2026-10-15', '', '', true) + day('2026-10-20', '', ' aria-current="date"'), controls)
        + '</div><p class="hw-calendar-message" role="status"></p><input name="visit" type="hidden" value="2026-10-15"></input></section>');
      expect(adapter.warnings()).toEqual([]);
    });

    it('[CALENDAR-10] names the region by the calendar and its month, and by the element that names the calendar when there is one', async () => {
      const named = await open('Calendar', { labelledBy: 'title', label: undefined, month: '2026-10-01' }), id = named.root().id;
      expect(named.root().getAttribute('aria-labelledby')).toBe('title'); expect(named.root().hasAttribute('aria-label')).toBe(false);
      expect(named.one('[role=application]').getAttribute('aria-labelledby')).toBe(`title ${id}-month`);
      expect(adapter.warnings()).toEqual([]);
    });

    it('[CALENDAR-10] holds only controls and live regions inside the application region, where a screen reader reads nothing else', async () => {
      const view = await open('Calendar', { ...hijri, ...selects, value: '2026-10-15', renderDay: () => 'free', footer: 'Legend', visibleMonths: 2 });
      const region = view.one('[role=application]'), walker = document.createTreeWalker(region, NodeFilter.SHOW_TEXT), lone: string[] = [];
      while (walker.nextNode()) if (walker.currentNode.textContent!.trim() && !walker.currentNode.parentElement!.closest('button, select, th, [aria-live], [role=img], [role=tooltip]')) lone.push(walker.currentNode.textContent!);
      expect(lone).toEqual([]);
      for (const outside of ['.hw-calendar-message', '.hw-calendar-footer']) expect(region.contains(view.one(outside)), outside).toBe(false);
      // The information about the supported range can be reached and has the name of the application.
      expect(view.one('[role=img]').tabIndex).toBe(0); expect(view.one('[role=img]').getAttribute('aria-label')).toBe('Supported dates');
      expect(view.one('[role=img] .hw-icon').dataset.icon).toBe('information-circle');
    });

    it('[CALENDAR-11] shows a select for the month and one for the year when both have a name; one alone is reported', async () => {
      const view = await open('Calendar', { ...selects, value: '2026-10-15', min: '2026-09-10', max: '2028-02-05' });
      const heading = view.one('.hw-calendar-heading'), lists = () => view.all<HTMLSelectElement>('select');
      expect([...heading.children].map(child => child.className.trim())).toEqual(['hw-sr-only', 'hw-select hw-calendar-month-select', 'hw-select hw-calendar-year-select']);
      expect(lists().map(select => [select.getAttribute('aria-label'), select.dataset.size, select.getAttribute('form'), select.form, select.name, select.disabled])).toEqual([['Month', 'sm', '', null, '', false], ['Year', 'sm', '', null, '', false]]);
      // The heading still names the grid.
      expect(view.headings()).toEqual(['October 2026']); expect(view.one('table').getAttribute('aria-labelledby')).toBe(heading.firstElementChild!.id);
      expect(lists().map(select => select.selectedOptions[0]!.text)).toEqual(['October', '2026']); expect([...lists()[1]!.options].map(option => option.text)).toEqual(['2026', '2027', '2028']);
      expect([...lists()[0]!.options].filter(option => !option.disabled).map(option => option.text)).toEqual(['September', 'October', 'November', 'December']);
      expect(adapter.warnings()).toEqual([]);
      const alone = await open('Calendar', { monthLabel: 'Month' });
      expect(alone.all('select')).toEqual([]); expect(alone.one('.hw-calendar-heading').firstElementChild!.className).toBe('');
      const warnings = adapter.warnings(); expect(warnings).toHaveLength(1); expect(warnings[0]).toContain('"yearLabel" when monthLabel is given');
    });

    it('[CALENDAR-11] reports one month for a choice, keeps the focus on the select and leaves the value and the form alone', async () => {
      const view = await open('Calendar', { ...selects, value: '2026-10-15', name: 'visit', max: '2027-12-31' }), [month, year] = view.all<HTMLSelectElement>('select');
      await view.pick(year!, '2027'); expect(view.months).toEqual(['2027-10-01']); expect(view.headings()).toEqual(['October 2027']); expect(view.active()).toBe(year);
      await view.pick(month!, 'December'); expect(view.months).toEqual(['2027-10-01', '2027-12-01']); expect(view.active()).toBe(month);
      expect([month, year].map(select => select!.selectedOptions[0]!.text)).toEqual(['December', '2027']); expect(view.values).toEqual([]);
      expect(view.submitted()).toEqual(['visit=2026-10-15']);
      // The form around the calendar is found although the selects belong to none.
      await view.reset(); expect(view.headings()).toEqual(['October 2026']);
    });

    it('[CALENDAR-11] names the Hijri months in the language of the application; a read-only calendar can be paged, a disabled one not', async () => {
      const view = await open('Calendar', { ...hijri, ...selects, locale: 'ar-SA', value: '2026-10-15', readOnly: true }), [month, year] = view.all<HTMLSelectElement>('select');
      expect(month!.options).toHaveLength(12); expect(month!.selectedOptions[0]!.text).toBe('جمادى الأولى'); expect(year!.selectedOptions[0]!.text).toContain('1448');
      await view.pick(month!, 'رمضان'); expect(view.months).toEqual(['2027-02-08']);
      await view.update({ disabled: true }); expect(view.all<HTMLSelectElement>('select').map(select => select.disabled)).toEqual([true, true]);
    });

    it('[CALENDAR-12] shows two months, each under its own name and with its own days only', async () => {
      const view = await open('Calendar', { visibleMonths: 2, value: '2026-10-31' }), id = view.root().id;
      expect(view.root().dataset.months).toBe('2'); expect(view.headings()).toEqual(['October 2026', 'November 2026']);
      expect(view.all('table').map(table => table.getAttribute('aria-labelledby'))).toEqual([`${id}-month`, `${id}-month-2`]);
      expect(view.all('.hw-calendar-heading > :first-child').map(heading => heading.id)).toEqual([`${id}-month`, `${id}-month-2`]);
      expect(view.one('[role=application]').getAttribute('aria-labelledby')).toBe(`${id} ${id}-month`);
      expect(view.all('.hw-calendar-month').map(month => month.querySelectorAll('.hw-calendar-prev, .hw-calendar-next').length)).toEqual([2, 0]);
      const dates = view.all('.hw-calendar-day').map(day => day.dataset.date!);
      expect(dates).toHaveLength(61); expect(new Set(dates).size).toBe(61); expect(view.all('[data-outside]')).toEqual([]);
      // Six rows in each, so that both keep their height, and cells without a day are empty.
      expect(view.all('table').map(table => table.querySelectorAll('tbody td').length)).toEqual([42, 42]); expect(view.all('td:empty')).toHaveLength(23);
      expect(view.stops()).toEqual(['2026-10-31']);
    });

    it('[CALENDAR-12] moves the focus from month to month and pages only when a key leaves both', async () => {
      const view = await open('Calendar', { visibleMonths: 2, value: '2026-10-31' });
      await view.focus('2026-10-31'); await view.key('ArrowRight'); expect(view.focused()).toBe('2026-11-01'); expect(view.stops()).toEqual(['2026-11-01']); expect(view.months).toEqual([]);
      await view.key('ArrowUp'); expect(view.focused()).toBe('2026-10-25'); expect(view.months).toEqual([]);
      await view.key('PageDown'); await view.key('PageDown'); expect(view.focused()).toBe('2026-12-25'); expect(view.headings()).toEqual(['November 2026', 'December 2026']); expect(view.months).toHaveLength(1); expect(view.months[0]).toMatch(/^2026-11/u);
      await view.key('PageUp'); await view.key('PageUp'); expect(view.focused()).toBe('2026-10-25'); expect(view.headings()).toEqual(['October 2026', 'November 2026']); expect(view.months[1]).toMatch(/^2026-10/u);
      await view.click(view.one('.hw-calendar-next')); expect(view.headings()).toEqual(['November 2026', 'December 2026']); expect(view.active()).toBe(view.one('.hw-calendar-next'));
    });

    it('[CALENDAR-12] stays on its months for a value that they show, and brings another one into view', async () => {
      const view = await open('Calendar', { visibleMonths: 2, value: '2026-10-31' });
      await view.update({ value: '2026-11-12' }); expect(view.headings()).toEqual(['October 2026', 'November 2026']); expect(view.stops()).toEqual(['2026-11-12']);
      await view.update({ value: '2027-03-02' }); expect(view.headings()[0]).toBe('March 2027'); expect(view.stops()).toEqual(['2027-03-02']); expect(view.months).toEqual([]);
    });

    it('[CALENDAR-12] stops at the limits with the months that are shown', async () => {
      const view = await open('Calendar', { visibleMonths: 2, value: '2026-10-31', min: '2026-10-05', max: '2026-12-24' }), ends = () => ['prev', 'next'].map(way => view.one(`.hw-calendar-${way}`).getAttribute('aria-disabled'));
      expect(ends()).toEqual(['true', null]); await view.click(view.one('.hw-calendar-next')); expect(view.headings()).toEqual(['November 2026', 'December 2026']); expect(ends()).toEqual([null, 'true']);
    });

    it('[CALENDAR-12] counts one month where the page shows only the first', async () => {
      const sheet = document.createElement('style'); sheet.id = 'one-month'; sheet.textContent = '.hw-calendar-month + .hw-calendar-month { display: none; }'; document.head.append(sheet);
      const view = await open('Calendar', { visibleMonths: 2, value: '2026-10-31' });
      expect(view.all('.hw-calendar-month')).toHaveLength(2);
      await view.focus('2026-10-31'); await view.key('ArrowRight'); expect(view.focused()).toBe('2026-11-01'); expect(view.headings()).toEqual(['November 2026', 'December 2026']); expect(view.months).toHaveLength(1);
    });

    it('[CALENDAR-14] lets the keyboard reach an unavailable day, which says why and is not chosen', async () => {
      const view = await open('Calendar', { value: '2026-10-29', name: 'visit', isDateDisabled: (date: string) => date === '2026-10-30', unavailableMessage }), taken = () => view.day('2026-10-30');
      expect([taken().getAttribute('aria-disabled'), taken().disabled, taken().tabIndex]).toEqual(['true', false, -1]); expect(view.day('2026-10-29').hasAttribute('aria-disabled')).toBe(false);
      await view.focus('2026-10-29'); await view.key('ArrowRight'); expect(view.focused()).toBe('2026-10-30'); expect(view.stops()).toEqual(['2026-10-30']); expect(view.message()).toBe('');
      await view.click(taken()); expect(view.message()).toBe(`${full('2026-10-30')} is taken.`); expect(view.focused()).toBe('2026-10-30');
      expect(view.values).toEqual([]); expect(view.submitted()).toEqual(['visit=2026-10-29']); expect(view.one('[aria-selected=true] button').dataset.date).toBe('2026-10-29');
      // The reason goes with the next day.
      await view.key('ArrowLeft'); expect(view.message()).toBe('');
      expect(adapter.warnings()).toEqual([]);
    });

    it('[CALENDAR-14] prefers the reason for one day, and asks for the text that every day can use', async () => {
      const view = await open('Calendar', { value: '2026-10-14', disabledDates: ['2026-10-15', '2026-10-16'], getUnavailableMessage: (date: string) => date === '2026-10-15' ? 'National holiday.' : '' });
      const [warning] = adapter.warnings(); expect(warning).toContain('"unavailableMessage" when disabledDates is given');
      await view.click(view.day('2026-10-15')); expect(view.message()).toBe('National holiday.'); await view.click(view.day('2026-10-16')); expect(view.message()).toBe('');
    });

    it('[CALENDAR-14] uses the text for every day where there is no reason for one', async () => {
      const both = await open('Calendar', { value: '2026-10-14', disabledDates: ['2026-10-16'], unavailableMessage, getUnavailableMessage: () => '' });
      await both.click(both.day('2026-10-16')); expect(both.message()).toBe(`${full('2026-10-16')} is taken.`); expect(adapter.warnings()).toEqual([]);
    });

    it('[CALENDAR-14] keeps disabled for days outside the limits, and leads a key that would leave them to the last day inside', async () => {
      const view = await open('Calendar', { value: '2026-10-15', min: '2026-10-10', max: '2026-10-22' });
      expect([view.day('2026-10-09').disabled, view.day('2026-10-10').disabled, view.day('2026-10-22').disabled, view.day('2026-10-23').disabled]).toEqual([true, false, false, true]);
      expect(view.all('[aria-disabled]')).toEqual([view.one('.hw-calendar-prev'), view.one('.hw-calendar-next')]);
      await view.focus('2026-10-15'); await view.key('PageDown'); expect(view.focused()).toBe('2026-10-22'); expect(await view.key('ArrowRight')).toBe(true); expect(view.focused()).toBe('2026-10-22');
      await view.key('ArrowUp'); await view.key('PageUp'); expect(view.focused()).toBe('2026-10-10'); expect(view.months).toEqual([]);
    });

    it('[CALENDAR-14] begins on a day that can be chosen, and on the first one of a month that has none', async () => {
      const view = await open('Calendar', { value: '2026-10-15', disabledDates: ['2026-10-15'], unavailableMessage }); expect(view.stops()).toEqual(['2026-10-20']);
      await view.update({ disabledDates: ['2026-10-15', '2026-10-20'] }); expect(view.stops()).toEqual(['2026-10-01']);
      const full = await open('Calendar', { month: '2026-10-01', min: '2026-10-06', isDateDisabled: () => true, unavailableMessage }); expect(full.stops()).toEqual(['2026-10-06']);
    });

    it('[CALENDAR-14] says and chooses nothing in a read-only calendar', async () => {
      const view = await open('Calendar', { value: '2026-10-15', readOnly: true, disabledDates: ['2026-10-16'], unavailableMessage });
      await view.click(view.day('2026-10-16')); await view.click(view.day('2026-10-14')); expect(view.message()).toBe(''); expect(view.values).toEqual([]); expect(view.focused()).toBe('2026-10-14');
    });

    it('[CALENDAR-23] refuses the days of both lists, follows them, and submits none of them', async () => {
      const view = await open('Calendar', { value: '2026-10-14', name: 'visit', disabledDates: ['2026-10-13'], disabledWeekdays: [5, 6], unavailableMessage });
      const refused = () => view.all('.hw-calendar-day:not([data-outside])').filter(day => day.getAttribute('aria-disabled') === 'true').map(day => Number(day.textContent));
      expect(refused()).toEqual([2, 3, 9, 10, 13, 16, 17, 23, 24, 30, 31]); expect(view.submitted()).toEqual(['visit=2026-10-14']);
      await view.update({ disabledDates: ['2026-10-14'], disabledWeekdays: [0] }); expect(refused()).toEqual([4, 11, 14, 18, 25]); expect(view.submitted()).toEqual(['visit=']);
    });

    it('[CALENDAR-16] shows short names of the weekdays and reads the full ones', async () => {
      const heads = (view: { all(selector: string): HTMLElement[] }) => view.all('th').map(head => [...head.children].map(part => [part.className, part.getAttribute('aria-hidden'), part.textContent])).slice(0, 2);
      expect(heads(await open('Calendar'))).toEqual([[['hw-calendar-weekday', 'true', 'Sun'], ['hw-sr-only', null, 'Sunday']], [['hw-calendar-weekday', 'true', 'Mon'], ['hw-sr-only', null, 'Monday']]]);
      expect(heads(await open('Calendar', { weekdayFormat: 'narrow', weekStartsOn: 1 }))).toEqual([[['hw-calendar-weekday', 'true', 'M'], ['hw-sr-only', null, 'Monday']], [['hw-calendar-weekday', 'true', 'T'], ['hw-sr-only', null, 'Tuesday']]]);
      // A long name brings the short one for a small calendar, and the names of the whole week for the width of a column.
      const long = await open('Calendar', { weekdayFormat: 'long' }), [name, compact] = long.one('.hw-calendar-weekday').children as unknown as [HTMLElement, HTMLElement];
      expect([name.textContent, compact.className, compact.textContent]).toEqual(['Sunday', 'hw-calendar-weekday-compact', 'Sun']); expect(name.dataset.names).toBe('Sunday\nMonday\nTuesday\nWednesday\nThursday\nFriday\nSaturday');
      expect(long.one('th .hw-sr-only').textContent).toBe('Sunday');
    });

    it('[CALENDAR-17] shows content of the application below the number, outside the name of the day, and a footer after the status', async () => {
      const view = await open('Calendar', { value: '2026-10-15', renderDay: ({ value, outside }: CalendarDayState) => outside ? '' : `€${value.slice(8)}`, footer: 'Prices in euros' }), day = view.day('2026-10-15');
      expect(outline(day)).toBe(`<button aria-label="${full('2026-10-15')}" class="hw-calendar-day" data-content="true" data-date="2026-10-15" tabindex="0" type="button"><span class="hw-calendar-day-number">15</span><span class="hw-calendar-day-content">€15</span></button>`);
      expect(view.one('.hw-calendar-message + .hw-calendar-footer').textContent!.trim()).toBe('Prices in euros');
      const plain = await open('Calendar', { value: '2026-10-15' }); expect(plain.day('2026-10-15').innerHTML.replace(/<!--.*?-->/gu, '')).toBe('15'); expect(plain.all('.hw-calendar-footer').filter(footer => footer.textContent)).toEqual([]);
    });

    it('[CALENDAR-18] gives the name of a day its state, and the full date where the application has no name', async () => {
      const view = await open('Calendar', { value: '2026-10-15', disabledDates: ['2026-10-16'], unavailableMessage, getDayLabel: (date: string, day: CalendarDayState) => date === '2026-10-21' ? '' : [date, day.selected && 'chosen', day.today && 'today', day.unavailable && 'taken', day.outside && 'outside'].filter(Boolean).join(' ') });
      expect(['2026-10-15', '2026-10-16', '2026-10-20', '2026-10-21', '2026-09-30'].map(date => view.day(date).getAttribute('aria-label'))).toEqual(['2026-10-15 chosen', '2026-10-16 taken', '2026-10-20 today', full('2026-10-21'), '2026-09-30 outside']);
    });

    it('[CALENDAR-18] says once what the reader chose, and nothing about a value of the application', async () => {
      const view = await open('Calendar', { value: '2026-10-15', getSelectedMessage: (date: string) => `${date} is chosen.` }), status = view.one('.hw-calendar-message');
      expect(view.message()).toBe(''); await view.choose('2026-10-20'); expect(view.message()).toBe('2026-10-20 is chosen.'); expect(view.values).toEqual(['2026-10-20']);
      const written = vi.fn(), observer = new MutationObserver(written); observer.observe(status, { childList: true, characterData: true, subtree: true });
      await view.key('ArrowRight'); expect(view.message()).toBe('2026-10-20 is chosen.'); observer.disconnect(); expect(written).not.toHaveBeenCalled();
      await view.update({ value: '2026-10-22' }); expect(view.message()).toBe('');
      await view.choose('2026-10-23'); expect(view.message()).toBe('2026-10-23 is chosen.'); await view.click(view.one('.hw-calendar-next')); expect(view.message()).toBe('');
      // A day of the next month takes the message along with the month.
      await view.choose('2026-12-01'); expect(view.headings()).toEqual(['December 2026']); expect(view.message()).toBe('2026-12-01 is chosen.'); expect(view.one('.hw-calendar-message')).toBe(status);
      expect(adapter.warnings()).toEqual([]);
    });

    it('[CALENDAR-19] keeps the focus on a month button that reaches the last allowed month', async () => {
      const view = await open('Calendar', { value: '2026-10-15', min: '2026-09-20', max: '2026-11-10' }), button = view.one<HTMLButtonElement>('.hw-calendar-next');
      await view.act(() => button.focus()); await view.click(button); expect(view.headings()).toEqual(['November 2026']); expect(view.active()).toBe(button);
      expect([button.disabled, button.getAttribute('aria-disabled'), button.getAttribute('aria-label'), button.tabIndex]).toEqual([false, 'true', 'Next month', 0]);
      await view.click(button); expect(view.headings()).toEqual(['November 2026']); expect(view.months).toHaveLength(1);
      await view.update({ disabled: true }); expect([button.disabled, button.hasAttribute('aria-disabled')]).toEqual([true, false]);
    });

    it('[CALENDAR-20] can be walked through while the free days are looked up, and says so once', async () => {
      const view = await open('Calendar', { value: '2026-10-15', loading: true, loadingMessage: 'Looking for free days.', disabledDates: ['2026-10-16'], unavailableMessage }), status = view.one('.hw-calendar-message');
      expect(view.one('table').getAttribute('aria-busy')).toBe('true'); expect(view.message()).toBe('Looking for free days.'); expect(outline(status.firstElementChild!)).toBe('<span aria-hidden="true" class="hw-spinner" data-size="sm"></span>');
      expect(view.all('.hw-calendar-day').every(day => day.getAttribute('aria-disabled') === 'true' && !(day as HTMLButtonElement).disabled)).toBe(true); expect(view.stops()).toEqual(['2026-10-15']);
      const written = vi.fn(), observer = new MutationObserver(written); observer.observe(status, { childList: true, characterData: true, subtree: true });
      await view.focus('2026-10-15'); await view.key('ArrowRight'); await view.click(view.day('2026-10-16')); expect(view.focused()).toBe('2026-10-16'); expect(view.values).toEqual([]);
      await view.click(view.one('.hw-calendar-next')); expect(view.headings()).toEqual(['November 2026']); expect(view.message()).toBe('Looking for free days.'); observer.disconnect(); expect(written).not.toHaveBeenCalled();
      await view.click(view.one('.hw-calendar-prev')); await view.focus('2026-10-16'); await view.update({ loading: false });
      expect(view.focused()).toBe('2026-10-16'); expect(view.message()).toBe(''); expect(view.one('table').hasAttribute('aria-busy')).toBe(false); expect(view.all('.hw-calendar-day[aria-disabled]').map(day => day.dataset.date)).toEqual(['2026-10-16']);
      expect(adapter.warnings()).toEqual([]);
    });

    it('[CALENDAR-20] asks for the words of the status while it loads', async () => {
      const view = await open('Calendar', { loading: true }); expect(view.message()).toBe(''); expect(view.one('.hw-calendar-message').childElementCount).toBe(0);
      const warnings = adapter.warnings(); expect(warnings).toHaveLength(1); expect(warnings[0]).toContain('"loadingMessage" when loading is true');
    });

    it('[CALENDAR-22] keeps the focus on its day when the calendar system changes, also while the application holds the month', async () => {
      const view = await open('Calendar', { ...hijri, calendar: 'gregory', value: '', defaultMonth: '2026-10-01' });
      await view.focus('2026-10-28'); await view.update({ calendar: 'islamic-umalqura' }); expect(view.focused()).toBe('2026-10-28'); expect(view.day('2026-10-28').hasAttribute('data-outside')).toBe(false);
      if (!adapter.holdsMonth) return;
      // October 2026 holds days of two Hijri months: the application is told which one the focus needs.
      const held = await open('Calendar', { ...hijri, calendar: 'gregory', month: '2026-10-01' });
      await held.focus('2026-10-28'); await held.update({ calendar: 'islamic-umalqura' }); expect(held.focused()).toBeDefined(); expect(held.root().contains(held.active())).toBe(true);
    });
  });

  describe('RangeCalendar', () => {
    it('[RANGE-CALENDAR-03] marks the days of the range in the markup of the calendar and submits its two ends', async () => {
      const view = await open('RangeCalendar', { value: ['2026-10-30', '2026-11-02'], startName: 'from', endName: 'to' }), id = view.root().id;
      const day = (date: string, place: string) => `<td aria-selected="true" data-range="${place}" role="gridcell"><button aria-label="${full(date)}" class="hw-calendar-day" data-date="${date}" tabindex="${place === 'start' ? 0 : -1}" type="button">${Number(date.slice(8))}</button></td>`;
      expect(outline(view.root(), id, ['2026-10-30', '2026-10-31', '2026-11-02'])).toBe('<section aria-label="Date" class="hw-calendar hw-range-calendar" data-calendar="gregory" data-months="2" id="ID"><div aria-labelledby="ID ID-month" class="hw-calendar-months" role="application">'
        + monthMarkup('ID-month', 'October 2026', ' aria-multiselectable="true"', day('2026-10-30', 'start') + day('2026-10-31', 'middle'), controls)
        + monthMarkup('ID-month-2', 'November 2026', ' aria-multiselectable="true"', day('2026-11-02', 'end'))
        + '</div><p class="hw-calendar-message" role="status"></p><input name="from" type="hidden" value="2026-10-30"></input><input name="to" type="hidden" value="2026-11-02"></input></section>');
      expect(view.submitted()).toEqual(['from=2026-10-30', 'to=2026-11-02']); expect(adapter.warnings()).toEqual([]);
      await view.update({ value: ['2026-10-30', '2026-10-30'] }); expect(range(view.all('[aria-selected=true] > button'))).toEqual(['10-30 single']);
    });

    it('[RANGE-CALENDAR-04] takes a first and a last day in any order and reports each range once', async () => {
      const view = await open('RangeCalendar', { value: ['', ''], startName: 'from', endName: 'to' }), chosen = () => range(view.all('[aria-selected=true] > button'));
      expect(chosen()).toEqual([]); expect(view.submitted()).toEqual(['from=', 'to=']);
      await view.choose('2026-10-12'); expect(chosen()).toEqual(['10-12 single']); expect(view.values).toEqual([]); expect(view.focused()).toBe('2026-10-12');
      await view.choose('2026-10-14'); expect(chosen()).toEqual(['10-12 start', '10-13 middle', '10-14 end']); expect(view.values).toEqual([['2026-10-12', '2026-10-14']]); expect(view.submitted()).toEqual(['from=2026-10-12', 'to=2026-10-14']);
      // The next choice starts again: the old range counts until the new one is complete.
      await view.choose('2026-10-20'); expect(chosen()).toEqual(['10-20 single']); expect(view.submitted()).toEqual(['from=2026-10-12', 'to=2026-10-14']);
      await view.choose('2026-10-19'); expect(view.values).toEqual([['2026-10-12', '2026-10-14'], ['2026-10-19', '2026-10-20']]);
      await view.choose('2026-10-08'); await view.choose('2026-10-08'); expect(chosen()).toEqual(['10-08 single']); expect(view.values).toHaveLength(3); expect(view.values[2]).toEqual(['2026-10-08', '2026-10-08']);
      await view.choose('2026-10-08'); await view.choose('2026-10-08'); expect(view.values).toHaveLength(3);
    });

    it('[RANGE-CALENDAR-04] completes a range whose two days are pressed before the page is drawn again', async () => {
      const view = await open('RangeCalendar', { value: ['', ''], month: '2026-10-01' }), first = view.day('2026-10-14'), last = view.day('2026-10-12');
      await view.act(() => { first.click(); last.click(); }); expect(view.values).toEqual([['2026-10-12', '2026-10-14']]); expect(range(view.all('[aria-selected=true] > button'))).toEqual(['10-12 start', '10-13 middle', '10-14 end']); expect(view.message()).toBe('');
    });

    it('[RANGE-CALENDAR-05] shows the range up to the day under the pointer or with the focus', async () => {
      const view = await open('RangeCalendar', { value: ['', ''], month: '2026-10-01' }), preview = () => range(view.all('[data-preview] > button')), over = (date: string) => view.act(() => view.day(date).dispatchEvent(new MouseEvent('mouseover', { bubbles: true })));
      await over('2026-10-14'); expect(preview()).toEqual([]);
      await view.choose('2026-10-30'); await over('2026-11-01'); expect(view.all('[data-preview]').map(cell => cell.dataset.preview)).toEqual(['start', 'middle', 'end']);
      await over('2026-10-29'); expect(view.all('[data-preview]').map(cell => cell.dataset.preview)).toEqual(['start', 'end']); expect(view.all('[aria-selected=true]')).toHaveLength(1);
      // Without the pointer the day with the focus counts.
      await view.act(() => view.root().dispatchEvent(new MouseEvent('mouseleave'))); expect(preview()).toEqual([]);
      await view.key('ArrowRight'); expect(view.focused()).toBe('2026-10-31'); expect(view.all('[data-preview]').map(cell => cell.dataset.preview)).toEqual(['start', 'end']);
      await view.choose('2026-10-31'); expect(preview()).toEqual([]);
    });

    it('[RANGE-CALENDAR-06] ends the choice with Escape, which a dialog around it does not hear, and when the focus leaves', async () => {
      const view = await open('RangeCalendar', { value: ['2026-10-12', '2026-10-14'] }), chosen = () => range(view.all('[aria-selected=true] > button')), whole = ['10-12 start', '10-13 middle', '10-14 end'];
      expect(await view.act(() => view.day('2026-10-20').focus())).toBeUndefined(); expect(await view.key('Escape')).toBe(false);
      await view.choose('2026-10-20'); expect(chosen()).toEqual(['10-20 single']); expect(await view.key('Escape')).toBe(true); expect(chosen()).toEqual(whole); expect(view.message()).toBe(''); expect(view.focused()).toBe('2026-10-20');
      expect(await view.key('Escape')).toBe(false);
      await view.choose('2026-10-21'); await view.act(() => view.one('.hw-calendar-next').focus()); expect(chosen()).toEqual(['10-21 single']);
      const other = document.createElement('button'); view.form.append(other); await view.act(() => other.focus()); expect(chosen()).toEqual(whole); expect(view.values).toEqual([]); other.remove();
    });

    it('[RANGE-CALENDAR-07] asks for the last day and says once what was chosen', async () => {
      const view = await open('RangeCalendar', { value: ['', ''], getSelectedMessage: ([start, end]: [string, string]) => `From ${start} to ${end}.` });
      await view.choose('2026-10-12'); expect(view.message()).toBe(startMessage); await view.choose('2026-10-14'); expect(view.message()).toBe('From 2026-10-12 to 2026-10-14.');
      await view.update({ value: ['2026-10-01', '2026-10-02'] }); expect(view.message()).toBe('');
      const silent = await open('RangeCalendar', { startMessage: undefined }), warnings = adapter.warnings(); expect(warnings).toHaveLength(1); expect(warnings[0]).toContain('"startMessage"');
      await silent.choose('2026-10-12'); expect(silent.message()).toBe('');
    });

    it('[RANGE-CALENDAR-07] gives the name of a day its place in the range', async () => {
      const view = await open('RangeCalendar', { value: ['2026-10-12', '2026-10-14'], getDayLabel: (date: string, day: CalendarDayState) => `${date} ${day.range ?? 'free'}` });
      expect(['2026-10-12', '2026-10-13', '2026-10-14', '2026-10-15'].map(date => view.day(date).getAttribute('aria-label'))).toEqual(['2026-10-12 start', '2026-10-13 middle', '2026-10-14 end', '2026-10-15 free']);
    });

    it('[RANGE-CALENDAR-08] returns to the first range with the form, once, and submits no range that goes over the limits', async () => {
      const view = await open('RangeCalendar', { defaultValue: ['2026-10-12', '2026-10-14'], startName: 'from', endName: 'to' });
      await view.choose('2026-10-20'); await view.choose('2026-10-21'); await view.choose('2026-10-25'); await view.reset();
      expect(view.values).toEqual([['2026-10-20', '2026-10-21'], ['2026-10-12', '2026-10-14']]); expect(view.message()).toBe(''); expect(view.submitted()).toEqual(['from=2026-10-12', 'to=2026-10-14']);
      await view.reset(); expect(view.values).toHaveLength(2);
      await view.update({ max: '2026-10-13' }); expect(view.submitted()).toEqual(['from=', 'to=']);
    });

    it('[RANGE-LIMITS-03] refuses a last day that breaks the limits, in both directions, and keeps the first day', async () => {
      const view = await open('RangeCalendar', { value: ['', ''], month: '2026-10-01', visibleMonths: 1, minDays: 2, maxDays: 5, disabledDates: ['2026-10-12', '2026-10-18'], unavailableMessage: 'Not {date}.', getUnavailableMessage: (date: string, start?: string) => date === '2026-10-18' ? `${date} after ${start ?? 'nothing'}` : '' });
      const free = () => view.all('.hw-calendar-day:not([aria-disabled]):not([data-outside])').map(day => Number(day.textContent));
      expect(free()).toHaveLength(29); await view.click(view.day('2026-10-18')); expect(view.message()).toBe('2026-10-18 after nothing');
      // 15 October: from the 13th, behind the taken 12th, to the 17th, before the taken 18th.
      await view.choose('2026-10-15'); expect(free()).toEqual([13, 14, 15, 16, 17]);
      await view.click(view.day('2026-10-18')); expect(view.message()).toBe('2026-10-18 after 2026-10-15'); await view.click(view.day('2026-10-19')); expect(view.message()).toBe(`Not ${full('2026-10-19')}.`);
      expect(view.values).toEqual([]); expect(view.all('[aria-selected=true] > button').map(day => day.dataset.date)).toEqual(['2026-10-15']);
      // One day alone is too short, and the choice goes on.
      await view.click(view.day('2026-10-15')); expect(view.message()).toBe(`Not ${full('2026-10-15')}.`); await view.choose('2026-10-13'); expect(view.values).toEqual([['2026-10-13', '2026-10-15']]);
    });

    it('[RANGE-LIMITS-03] goes across taken days when the application allows it, and never ends on one', async () => {
      const view = await open('RangeCalendar', { value: ['', ''], month: '2026-10-01', visibleMonths: 1, allowUnavailable: true, isDateDisabled: (date: string, start?: string) => date === '2026-10-18' || (start === '2026-10-15' && date === '2026-10-21'), unavailableMessage });
      expect(view.day('2026-10-21').hasAttribute('aria-disabled')).toBe(false); await view.choose('2026-10-15'); expect(view.all('[aria-disabled]').filter(day => day.dataset.date).map(day => day.dataset.date)).toEqual(['2026-10-18', '2026-10-21']);
      await view.choose('2026-10-20'); expect(view.values).toEqual([['2026-10-15', '2026-10-20']]); expect(view.day('2026-10-18').parentElement!.dataset.range).toBe('middle'); expect(view.day('2026-10-18').getAttribute('aria-disabled')).toBe('true');
    });
  });

  describe('the calendar of DatePicker', () => {
    const show = async (options: SuiteOptions) => { const view = await open('DatePicker', options); await view.click(view.form.querySelector<HTMLButtonElement>('.hw-date-picker-trigger')!); return { ...view, dialog: () => view.form.querySelector('dialog')!, input: () => view.form.querySelector<HTMLInputElement>('input[type=text]')! }; };
    const type = (view: Awaited<ReturnType<typeof show>>, value: string) => view.act(() => { const input = view.input(); input.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); });
    const error = (view: Awaited<ReturnType<typeof show>>) => view.form.querySelector('.hw-error')?.textContent ?? '';

    it('[DATE-PICKER-16] hands the options of its calendar on', async () => {
      const view = await show({ ...selects, value: '2026-10-15', visibleMonths: 2, weekdayFormat: 'narrow', disabledWeekdays: [5], unavailableMessage, renderDay: (day: CalendarDayState) => `#${day.label}`, footer: 'Legend' });
      expect(view.form.querySelector<HTMLElement>('.hw-date-picker')!.dataset.months).toBe('2'); expect(view.headings()).toEqual(['October 2026', 'November 2026']); expect(view.all('select')).toHaveLength(2);
      expect(view.one('.hw-calendar-weekday').textContent).toBe('S'); expect(view.day('2026-10-16').getAttribute('aria-disabled')).toBe('true'); expect(view.day('2026-10-16').lastElementChild!.textContent).toBe('#16'); expect(view.one('.hw-calendar-footer').textContent!.trim()).toBe('Legend');
      expect(view.one('[role=application]').getAttribute('aria-labelledby')).toBe(`${view.root().id} ${view.root().id}-month`); expect(view.root().getAttribute('aria-label')).toBe('Choose a date');
      expect(view.focused()).toBe('2026-10-15'); expect(adapter.warnings()).toEqual([]);
    });

    it('[DATE-PICKER-17] stays open on an unavailable day and gives the same reason for a typed one', async () => {
      const view = await show({ value: '2026-10-15', disabledDates: ['2026-10-16', '2026-10-17'], unavailableMessage, getUnavailableMessage: (date: string) => date === '2026-10-17' ? 'National holiday.' : '' });
      await view.click(view.day('2026-10-16')); expect(view.dialog().open).toBe(true); expect(view.message()).toBe(`${full('2026-10-16')} is taken.`); expect(view.values).toEqual([]);
      await view.click(view.day('2026-10-14')); expect(view.dialog().open).toBe(false); expect(view.values).toEqual(['2026-10-14']);
      await type(view, '2026-10-16'); expect(error(view)).toBe(`${full('2026-10-16')} is taken.`); await type(view, '2026-10-17'); expect(error(view)).toBe('National holiday.');
    });

    it('[DATE-PICKER-18] judges a typed date only after the free days are known', async () => {
      const view = await show({ value: '2026-10-15', loading: true, loadingMessage: 'Looking for free days.', disabledDates: ['2026-10-16'], unavailableMessage });
      expect(view.message()).toBe('Looking for free days.'); await view.click(view.day('2026-10-14')); expect(view.dialog().open).toBe(true); expect(view.values).toEqual([]);
      await type(view, '2026-10-16'); expect(error(view)).toBe(''); expect(view.input().value).toBe('2026-10-16'); await view.update({ loading: false }); expect(error(view)).toBe(`${full('2026-10-16')} is taken.`);
    });
  });
}
