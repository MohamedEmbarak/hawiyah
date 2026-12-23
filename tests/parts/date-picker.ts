import { inside, march } from './calendar';
import type { Fixture } from './support';

const texts = { label: 'Date', locale: 'en', calendarLabel: 'Choose', openLabel: 'Open', closeLabel: 'Close', previousLabel: 'Back', nextLabel: 'On', calendarSystemLabel: 'Calendar', gregorianLabel: 'Gregorian', hijriLabel: 'Hijri', supportedRangeLabel: 'Range', invalidMessage: 'Not a date', unsupportedMessage: 'Not here', visibleMonths: 2 as const };

const place = 'its place differs';

export default {
  apart: { ...inside, 'hw-tooltip-trigger': place, 'hw-date-picker': 'Vue has a box of its own for it', 'hw-date-picker-value': place, 'hw-sr-only': place, 'hw-dialog-footer': 'only Angular writes an empty one' },
  vanilla: `<div class="hw-field hw-date-picker" data-hw="date-picker" data-hw-locale="en" data-hw-previous-label="Back" data-hw-next-label="On" data-hw-calendar-system-label="Calendar" data-hw-gregorian-label="Gregorian" data-hw-hijri-label="Hijri" data-hw-supported-range-label="Range" data-hw-invalid-message="Not a date" data-hw-unsupported-message="Not here" data-hw-visible-months="2">
    <label class="hw-label" for="date">Date</label><div class="hw-date-picker-control"><input class="hw-input" id="date" type="text" data-size="lg" data-variant="filled" data-hw-date-input value="2026-03-12"><button class="hw-button hw-date-picker-trigger" type="button" data-variant="ghost" data-size="md" data-hw-date-trigger aria-label="Open"><span class="hw-date-picker-icon" aria-hidden="true"></span></button>
    <dialog class="hw-dialog" data-hw-date-dialog aria-label="Choose"><header class="hw-dialog-header"><h2>Choose</h2><button class="hw-button" data-variant="ghost" data-size="md" type="button" data-hw-date-close aria-label="Close"><span class="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true"></span></button></header><div class="hw-dialog-body"><section class="hw-calendar" data-hw-date-calendar><div data-hw-calendar-footer>Legend</div></section></div></dialog></div></div>`,
  react: ({ DatePicker }, h) => [h(DatePicker, { ...texts, size: 'lg', variant: 'filled', defaultValue: '2026-03-12', footer: 'Legend' })],
  vue: ({ DatePicker }, h) => [h(DatePicker, { ...texts, size: 'lg', variant: 'filled', defaultValue: '2026-03-12' }, { footer: () => 'Legend' })],
  angular: `<hw-date-picker label="Date" locale="en" calendarLabel="Choose" openLabel="Open" closeLabel="Close" previousLabel="Back" nextLabel="On" calendarSystemLabel="Calendar" gregorianLabel="Gregorian" hijriLabel="Hijri" supportedRangeLabel="Range" invalidMessage="Not a date" unsupportedMessage="Not here" size="lg" variant="filled" value="2026-03-12" [visibleMonths]="2"><span hwCalendarFooter>Legend</span></hw-date-picker>`,
  before: march,
  show: root => root.querySelector<HTMLElement>('.hw-date-picker-trigger')!.click(),
} satisfies Fixture;
