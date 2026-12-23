// calendar: the states of Calendar that a reader can meet. A day of a visit with limits, days that are not available and
// the selects of the month and the year; a Hijri calendar with the full names of the weekdays and the Gregorian day below
// each number; two months; a calendar that waits for the free days; a read-only one; and an unavailable one. The specs set
// the clock to 20 October 2026. Every date is made up.
import { calendarCase, optionalTexts } from '../shared/calendars';

export default calendarCase('calendar', (t) => {
  const own = optionalTexts(t);
  return [
    { id: 'visit', label: t('Day of the visit', 'يوم الزيارة'), name: 'visit', value: '2026-10-15', min: '2026-10-05', max: '2027-03-25', disabledDates: ['2026-10-13'], disabledWeekdays: [5], ...own.unavailable, ...own.selects },
    { id: 'permit', label: t('Day of the permit', 'يوم التصريح'), value: '2026-10-12', weekdayFormat: 'long', content: true, ...own.hijri },
    { id: 'flight', label: t('Day of the flight', 'يوم الرحلة'), value: '2026-10-31', visibleMonths: 2 },
    { id: 'search', label: t('Day of the appointment', 'يوم الموعد'), value: '2026-10-22', ...own.loading },
    { id: 'approved', label: t('Approved day', 'اليوم المعتمد'), value: '2026-10-08', readOnly: true, weekdayFormat: 'narrow' },
    { id: 'closed', label: t('Day of the closed request', 'يوم الطلب المغلق'), value: '2026-10-08', disabled: true },
  ];
});
