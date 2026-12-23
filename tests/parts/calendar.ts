import { vi } from 'vitest';
import type { Fixture } from './support';

export const texts = { locale: 'en', previousLabel: 'Back', nextLabel: 'On', supportedRangeLabel: 'Range', unsupportedMessage: 'Not here', unavailableMessage: 'Not free', loadingMessage: 'Looking' };

const names = 'a span that shows the name of a weekday short or long, as the room allows';
/** What is private inside a calendar. The calendar of a range and the date picker hold it too. */
export const inside = { 'hw-calendar-weekday': names, 'hw-calendar-weekday-compact': names };
/** Today is a day of the month that shows. */
export const march = () => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-10T09:00:00Z') }); return () => vi.useRealTimers(); };

// Two months of the Hijri calendar with everything that an application may add, and one month that has no other beside it
// and whose free days are not known yet.
const full = { ...texts, label: 'Date', calendar: 'islamic-umalqura' as const, monthLabel: 'Month', yearLabel: 'Year', visibleMonths: 2 as const, disabledWeekdays: [5] };
const waiting = { ...texts, label: 'Time', min: '2026-03-01', max: '2026-03-31', loading: true };

export default {
  apart: inside, before: march,
  vanilla: `<section class="hw-calendar" id="full"><div data-hw-calendar-footer>Legend</div></section>
    <section class="hw-calendar" data-hw="calendar" aria-label="Time" data-hw-locale="en" data-hw-previous-label="Back" data-hw-next-label="On" data-hw-min="2026-03-01" data-hw-max="2026-03-31" data-hw-loading="true" data-hw-loading-message="Looking"></section>`,
  start: (root, { createCalendar }) => createCalendar(root.querySelector<HTMLElement>('#full')!, { ...full, value: '2026-03-12', renderDay: () => '1' }),
  react: ({ Calendar }, h) => [h(Calendar, { ...full, defaultValue: '2026-03-12', renderDay: () => '1', footer: 'Legend' }), h(Calendar, waiting)],
  vue: ({ Calendar }, h) => [h(Calendar, { ...full, defaultValue: '2026-03-12' }, { day: () => '1', footer: () => 'Legend' }), h(Calendar, waiting)],
  angular: `<ng-template #day>1</ng-template><hw-calendar label="Date" locale="en" previousLabel="Back" nextLabel="On" supportedRangeLabel="Range" unsupportedMessage="Not here" unavailableMessage="Not free" calendar="islamic-umalqura" monthLabel="Month" yearLabel="Year" [visibleMonths]="2" [disabledWeekdays]="[5]" value="2026-03-12" [dayTemplate]="day"><span hwCalendarFooter>Legend</span></hw-calendar>
    <hw-calendar label="Time" locale="en" previousLabel="Back" nextLabel="On" min="2026-03-01" max="2026-03-31" loading loadingMessage="Looking" />`,
} satisfies Fixture;
