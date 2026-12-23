// range-calendar: the states of RangeCalendar that a reader can meet. A stay of two to ten days with days that are not
// available, over two months; a Hijri range in one month that a line break cuts, with a legend; an empty calendar; and a
// read-only range. The specs set the clock to 20 October 2026. Every date is made up.
import { calendarCase, optionalTexts } from '../shared/calendars';

export default calendarCase('range-calendar', (t) => {
  const own = optionalTexts(t), startMessage = t('Choose the last day.', 'اختر اليوم الأخير.');
  return [
    { id: 'stay', label: t('Days of the stay', 'أيام الإقامة'), startMessage, startName: 'arrival', endName: 'departure', value: ['2026-10-28', '2026-11-03'], min: '2026-10-05', max: '2027-03-25', minDays: 2, maxDays: 10, disabledDates: ['2026-10-13', '2026-11-12'], ...own.unavailable },
    { id: 'leave', label: t('Days of the leave', 'أيام الإجازة'), startMessage, value: ['2026-10-15', '2026-10-28'], visibleMonths: 1, content: true, ...own.hijri },
    { id: 'empty', label: t('Days of the course', 'أيام الدورة'), startMessage, visibleMonths: 1 },
    { id: 'approved', label: t('Approved days', 'الأيام المعتمدة'), startMessage, value: ['2026-10-19', '2026-10-21'], readOnly: true, visibleMonths: 1 },
  ];
});
