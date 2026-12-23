'use client';
import { useEffect, useRef, useState } from 'react';
import { getDateRangeViolation } from '@hawiyah/core';
import type { DateRange } from '@hawiyah/core';
import { observeRangeChoice, selectRangeDate } from '@hawiyah/core/internal';
import { CalendarPanel } from './calendar.js';
import type { CalendarBaseProps } from './calendar.js';
import { sharedText, text, useControllable, useControlRef } from './shared.js';
import type { RootName } from './shared.js';

const noRange: DateRange = ['', ''];
export type RangeCalendarProps = CalendarBaseProps & RootName & {
  /** The first and the last day as Gregorian ISO dates; ['', ''] while nothing is chosen. */
  value?: DateRange; defaultValue?: DateRange;
  /** Called once for each complete range. */
  onValueChange?: (value: [string, string]) => void;
  /** Names under which a form submits the two dates. */
  startName?: string; endName?: string; form?: string;
  /** Said after the first day, for example the request to choose the last one. */
  startMessage?: string;
  /** Said once after the reader chose a range. */
  getSelectedMessage?: (range: DateRange) => string;
  /** One month, or two side by side (default 2). */
  visibleMonths?: 1 | 2;
  /** The shortest and the longest range in days. Both ends count, so 1 is one day. */
  minDays?: number; maxDays?: number;
  /** A range may go across days that cannot be chosen. */
  allowUnavailable?: boolean;
  /** Refuses a day; `start` is the first day while the last one is asked for. */
  isDateDisabled?: (value: string, start?: string) => boolean;
  /** The reason for one day. It is used instead of `unavailableMessage` when it returns a text. */
  getUnavailableMessage?: (value: string, start?: string) => string;
};
/** A calendar in which the reader chooses the first and the last day of a range. */
export function RangeCalendar({ value, defaultValue = noRange, onValueChange, startName, endName, form, startMessage, getSelectedMessage, visibleMonths = 2, ref, ...props }: RangeCalendarProps) {
  const [range, setRange] = useControllable<DateRange>(value, defaultValue, next => onValueChange?.([next[0], next[1]]));
  const [pending, setPending] = useState<string | undefined>(undefined), [reached, setReached] = useState<string | undefined>(undefined);
  const [root, assignRoot] = useControlRef<HTMLElement>(ref), field = useRef<HTMLInputElement | null>(null);
  const { min, max, minDays, maxDays, allowUnavailable, isDateDisabled, disabledDates, disabledWeekdays } = props;
  const rules = { calendar: sharedText('RangeCalendar', 'calendar', props.calendar) ?? 'gregory', min, max, minDays, maxDays, allowUnavailable, isDateDisabled, disabledDates, disabledWeekdays };
  const prompt = text('RangeCalendar', 'startMessage', startMessage);
  // The first day at once: the last one can be pressed before the next render.
  const first = useRef(pending); first.current = pending;
  const hold = (day?: string) => { first.current = day; setPending(day); setReached(undefined); }, drop = () => hold();
  useEffect(() => { const observer = observeRangeChoice(root.current!, { active: () => first.current !== undefined, reach: setReached, drop }); return () => observer.destroy(); }, [root]);
  const chosenOf = ([start, end]: DateRange) => ({ chosen: `${start}/${end}`, anchor: start || end });
  // A form never submits a range that the calendar would not let the reader choose.
  const [start, end] = getDateRangeViolation(range, rules) === '' ? range : noRange;
  function choose(date: string) {
    const next = selectRangeDate({ value: range, pending: first.current }, date);
    if (next.complete && getDateRangeViolation(next.value, rules) !== '') return false;
    hold(next.pending);
    if (!next.complete) return undefined;
    setRange(next.value); return chosenOf(next.value).chosen;
  }
  return <CalendarPanel {...props} {...chosenOf(range)} ref={assignRoot} component="RangeCalendar" visibleMonths={visibleMonths} range={{ value: range, pending }} reached={reached} onChoose={choose}
    prompt={pending ? prompt : undefined} chosenMessage={range[0] ? getSelectedMessage?.(range) : undefined} field={field} onReset={() => { drop(); setRange(defaultValue); return chosenOf(defaultValue); }}>
    {startName !== undefined && <input ref={field} type="hidden" name={startName} form={form} value={start} disabled={props.disabled} />}
    {endName !== undefined && <input ref={startName === undefined ? field : undefined} type="hidden" name={endName} form={form} value={end} disabled={props.disabled} />}
  </CalendarPanel>;
}
