import { inside, march, texts } from './calendar';
import type { Fixture } from './support';

const stay = { ...texts, label: 'Stay', startMessage: 'Choose the last day' };

export default {
  apart: inside, before: march,
  vanilla: '<section class="hw-calendar hw-range-calendar" data-hw="range-calendar" aria-label="Stay" data-hw-locale="en" data-hw-previous-label="Back" data-hw-next-label="On" data-hw-start-message="Choose the last day" data-hw-start="2026-03-09" data-hw-end="2026-03-12"></section>',
  react: ({ RangeCalendar }, h) => [h(RangeCalendar, { ...stay, defaultValue: ['2026-03-09', '2026-03-12'] })],
  vue: ({ RangeCalendar }, h) => [h(RangeCalendar, { ...stay, defaultValue: ['2026-03-09', '2026-03-12'] })],
  angular: `<hw-range-calendar label="Stay" locale="en" previousLabel="Back" nextLabel="On" startMessage="Choose the last day" [value]="['2026-03-09', '2026-03-12']" />`,
} satisfies Fixture;
