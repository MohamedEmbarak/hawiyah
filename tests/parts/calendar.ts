import { vi } from 'vitest';
import type { Fixture } from './support';

const texts = { label: 'Date', locale: 'en', previousLabel: 'Back', nextLabel: 'On', rangeLabel: 'Range', unsupportedMessage: 'Not here', calendar: 'islamic-umalqura' as const };

const own = 'the inside of the calendar is not yet the same in the four adapters';
/** What the calendars do not share. The date picker holds one too. */
export const apart = {
  'hw-calendar-header': own, 'hw-calendar-toolbar': own, 'hw-calendar-content': own, 'hw-calendar-weekday': own,
  'hw-calendar-info': own, 'hw-calendar-info-icon': own, 'hw-calendar-range': own, 'hw-tooltip': own, 'hw-tooltip-anchor': own, 'hw-tooltip-trigger': own, 'hw-icon': own,
  'data-calendar': own, 'data-date': own, 'data-outside': own, 'data-selected': own, 'data-today': own,
  'hw-calendar': 'a section in React, a div in Vue and Angular', 'hw-field': 'only the calendar of Angular is a field too',
};

export default {
  apart,
  // Today is a day of the month that shows.
  before: () => { vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-10T09:00:00Z') }); return () => vi.useRealTimers(); },
  vanilla: '<section class="hw-calendar" data-hw="calendar" data-hw-locale="en" data-hw-calendar="islamic-umalqura" aria-label="Date" data-hw-previous-label="Back" data-hw-next-label="On" data-hw-range-label="Range" data-hw-unsupported-message="Not here" data-hw-value="2026-03-12"></section>',
  react: ({ Calendar }, h) => [h(Calendar, { ...texts, defaultValue: '2026-03-12' })],
  vue: ({ Calendar }, h) => [h(Calendar, { ...texts, defaultValue: '2026-03-12' })],
  angular: '<hw-calendar label="Date" locale="en" previousLabel="Back" nextLabel="On" rangeLabel="Range" unsupportedMessage="Not here" calendar="islamic-umalqura" value="2026-03-12" />',
} satisfies Fixture;
