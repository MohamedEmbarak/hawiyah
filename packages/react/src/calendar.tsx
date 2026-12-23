'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { formatCalendarDate, getCalendarMonth, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from '@hawiyah/core';
import type { CalendarSystem, HeadingLevel } from '@hawiyah/core';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { Tooltip } from './tooltip.js';
import { cx, headingTag, ownText, rootLabel, sharedText, text, useControllable, useRootRef } from './shared.js';
import type { RootName } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export function dateMessage(message: string) {
  return message.split(/([0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2})/u).map((part, index) =>
    /^[0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2}$/u.test(part) ? <bdi key={index} dir="ltr">{part}</bdi> : part);
}

interface CalendarBaseProps extends Omit<ComponentPropsWithRef<'section'>, 'defaultValue' | 'onChange'> {
  value?: string; defaultValue?: string; onValueChange?: (value: string) => void;
  /** An ISO date in the shown month. */
  month?: string; defaultMonth?: string; onMonthChange?: (month: string) => void;
  /** BCP 47 tag for the month, weekday and date names that Intl prints. */
  min?: string; max?: string; locale?: string; weekStartsOn?: number;
  isDateDisabled?: (value: string) => boolean; disabled?: boolean; readOnly?: boolean;
  previousLabel?: string; nextLabel?: string; getDayLabel?: string | ((value: string) => string);
  name?: string; form?: string;
  /** Level of the month heading, 1 to 6 (default 3). */
  headingLevel?: HeadingLevel;
}
/** `rangeLabel` names the supported-range information and `unsupportedMessage` announces a value the Umm al-Qura calendar cannot show; both are required with that calendar. */
export type CalendarProps = CalendarBaseProps & RootName & { calendar?: CalendarSystem; rangeLabel?: string; unsupportedMessage?: string };
/** The calendar of Calendar and of DatePicker; `component` is the one whose texts it reads, and `onDayFocus` tells a component that
 * holds the month which day of it has the focus. Internal: not exported from index.ts. */
export function CalendarPanel({ component, onDayFocus, value, defaultValue = '', onValueChange, month, defaultMonth, onMonthChange, min, max, locale, calendar: ownCalendar, weekStartsOn = 0, isDateDisabled, disabled, readOnly, label, previousLabel, nextLabel, rangeLabel, unsupportedMessage, getDayLabel, name, form, headingLevel, className, ref, ...props }: CalendarProps & { component: string; onDayFocus?: (date: string) => void }) {
  const Heading = headingTag(headingLevel, 3);
  const [, assign] = useRootRef(ref, (root, options) => root.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]')?.focus(options));
  const calendar = sharedText(component, 'calendar', ownCalendar) ?? 'gregory';
  const tag = text(component, 'locale', locale); const names = { label: rootLabel(component, props, label, component === 'Calendar' ? 'label' : 'calendarLabel'), previous: text(component, 'previousLabel', previousLabel), next: text(component, 'nextLabel', nextLabel), range: calendar === 'islamic-umalqura' ? text(component, 'rangeLabel', rangeLabel, "calendar is 'islamic-umalqura'") : undefined, unsupported: calendar === 'islamic-umalqura' ? text(component, 'unsupportedMessage', unsupportedMessage, "calendar is 'islamic-umalqura'") : undefined, day: ownText(component, 'getDayLabel', getDayLabel) };
  const id = useId(); const nativeValue = useRef<HTMLInputElement | null>(null); const [selected, select] = useControllable(value, defaultValue, onValueChange);
  // Only another month is reported, and not one that follows a value.
  const quiet = useRef(false);
  const firstMonth = (date: string) => defaultMonth ?? (isDateInRange(date, min, max) ? date : undefined);
  const [visibleMonth, setMonth] = useControllable<string | undefined>(month, firstMonth(selected), next => { if (next && !quiet.current) onMonthChange?.(next); });
  const previousSelected = useRef(selected);
  useEffect(() => {
    if (previousSelected.current === selected) return;
    previousSelected.current = selected;
    // A new value is the new tab stop, also under a controlled month; the month follows only a value inside min and max.
    setFocused(isDateInRange(selected) ? selected : undefined);
    if (month === undefined && isDateInRange(selected, min, max)) { quiet.current = true; setMonth(selected); quiet.current = false; }
  }, [selected, month]);
  const [focused, setFocused] = useState<string | undefined>(isDateInRange(selected) ? selected : undefined); const shouldFocus = useRef(false); const buttons = useRef(new Map<string, HTMLButtonElement>());
  const pageOf = (date: string | undefined) => tag === undefined ? undefined : getCalendarMonth({ month: date && isDateInRange(date) ? date : undefined, value: isDateInRange(selected) ? selected : undefined, min, max, locale: tag, calendar, weekStartsOn, fixedWeeks: true });
  const model = pageOf(visibleMonth); const shown = (date: string | undefined) => model?.days.some(day => day.value === date && !day.outside);
  // From the month asked for last: two presses in one task move two months.
  const turn = (way: 'previous' | 'next') => { setMonth(held => { const page = pageOf(held); return (way === 'next' ? page?.hasNext : page?.hasPrevious) ? page![way] : held; }); setFocused(undefined); };
  const unavailable = (day: string) => Boolean(disabled || !isCalendarDateSupported(day, calendar) || !isDateInRange(day, min, max) || isDateDisabled?.(day));
  const focusValue = model?.days.find(day => day.value === focused && !unavailable(day.value))?.value ?? model?.days.find(day => day.selected && !unavailable(day.value))?.value ?? model?.days.find(day => day.today && !unavailable(day.value))?.value ?? model?.days.find(day => !day.outside && !unavailable(day.value))?.value ?? model?.days.find(day => !unavailable(day.value))?.value;
  useFormReset(nativeValue, () => {
    // The first month again, without one the month of today; a bound value that takes the default back does not move it.
    previousSelected.current = defaultValue; select(defaultValue); setFocused(defaultValue || undefined);
    if (month !== undefined) return;
    const first = firstMonth(defaultValue) ?? (tag === undefined ? undefined : getCalendarMonth({ min, max, locale: tag, calendar }).days.find(day => !day.outside)!.value);
    quiet.current = !model || Boolean(shown(first)); setMonth(first); quiet.current = false;
  });
  useEffect(() => { if (shouldFocus.current && focused) { const button = buttons.current.get(focused); if (button) { button.focus(); shouldFocus.current = false; } } }, [focused, model?.label]);
  const hidden = <input ref={nativeValue} type="hidden" name={name} form={form} value={isCalendarDateSupported(selected, calendar) && isDateInRange(selected, min, max) && !isDateDisabled?.(selected) ? selected : ''} disabled={disabled} />;
  if (!model || tag === undefined) return <section {...props} ref={assign} className={cx('hw-calendar', className)} aria-label={names.label} data-calendar={calendar}>{hidden}</section>;
  const fullLabel = (date: string) => names.day?.(date) ?? (isCalendarDateSupported(date, calendar) ? formatCalendarDate(date, { locale: tag, calendar, dateStyle: 'full' }) : date);
  function navigate(current: string, key: string, shift: boolean, direction: string) {
    if (!model) return;
    try {
    const column = model.days.findIndex(day => day.value === current) % 7;
    let next: string; let step = 1;
    if (key === 'ArrowLeft' || key === 'ArrowRight') { step = (key === 'ArrowRight' ? 1 : -1) * (direction === 'rtl' ? -1 : 1); next = moveCalendarDate(current, step, 'day', calendar); }
    else if (key === 'ArrowUp' || key === 'ArrowDown') { step = key === 'ArrowDown' ? 7 : -7; next = moveCalendarDate(current, step, 'day', calendar); }
    else if (key === 'Home' || key === 'End') { step = key === 'Home' ? 1 : -1; next = moveCalendarDate(current, key === 'Home' ? -column : 6 - column, 'day', calendar); }
    else { step = key === 'PageDown' ? 1 : -1; next = moveCalendarDate(current, step, shift ? 'year' : 'month', calendar); }
    for (let attempts = 0; attempts < 366 && unavailable(next); attempts++) {
      if ((min && next < min && step < 0) || (max && next > max && step > 0)) return;
      next = moveCalendarDate(next, step, 'day', calendar);
    }
    if (unavailable(next)) return;
    shouldFocus.current = true; setFocused(next);
    if (!shown(next)) setMonth(next);
    } catch (error) { if (!(error instanceof RangeError)) throw error; }
  }
  // Another calendar shows the month of the day that had the focus last. A week is keyed by its first day, so that the day
  // keeps the focus although its week is in another row then.
  return <section {...props} ref={assign} className={cx('hw-calendar', className)} aria-label={names.label} data-calendar={calendar}>
    <header className="hw-calendar-header"><Button variant="ghost" className="hw-calendar-prev" aria-label={names.previous} disabled={disabled || !model.hasPrevious} onClick={() => turn('previous')}><Icon name="arrow-left-01" size="md" /></Button><div className="hw-calendar-heading"><Heading id={`${id}-month`} aria-live="polite">{model.label}</Heading>{calendar === 'islamic-umalqura' && <Tooltip className="hw-calendar-info" content={[names.range, `\u2066${UMALQURA_MIN_DATE} – ${UMALQURA_MAX_DATE}\u2069`].filter(Boolean).join(' ')}><span tabIndex={0} role="img" className="hw-calendar-info-icon hw-tooltip-trigger" aria-label={names.range}>i</span></Tooltip>}</div><Button variant="ghost" className="hw-calendar-next" aria-label={names.next} disabled={disabled || !model.hasNext} onClick={() => turn('next')}><Icon name="arrow-right-01" size="md" /></Button></header>
    <table role="grid" aria-readonly={readOnly || undefined} aria-labelledby={`${id}-month`} className="hw-calendar-grid"><thead><tr>{model.weekdays.map((day, index) => <th key={index} scope="col">{day}</th>)}</tr></thead><tbody>{Array.from({ length: 6 }, (_, row) => <tr key={model.days[row * 7]?.value ?? row}>{model.days.slice(row * 7, row * 7 + 7).map(day => <td key={day.value} role="gridcell" aria-selected={day.selected}><button type="button" className="hw-calendar-day" data-date={day.value} data-outside={day.outside || undefined} aria-label={fullLabel(day.value)} aria-current={day.today ? 'date' : undefined} disabled={unavailable(day.value)} tabIndex={focusValue === day.value ? 0 : -1} ref={node => { if (node) buttons.current.set(day.value, node); else buttons.current.delete(day.value); }} onFocus={() => { setFocused(day.value); if (!day.outside) { quiet.current = true; setMonth(day.value); quiet.current = false; onDayFocus?.(day.value); } }} onClick={() => { if (!readOnly) { select(day.value); setFocused(day.value); if (day.outside) setMonth(day.value); } }} onKeyDown={event => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) { event.preventDefault(); navigate(day.value, event.key, event.shiftKey, getDirection(event.currentTarget)); } }}>{day.label}</button></td>)}</tr>)}</tbody></table>
    <p role="status" className="hw-sr-only">{selected && !isCalendarDateSupported(selected, calendar) && names.unsupported ? dateMessage(names.unsupported) : null}</p>
    {hidden}
  </section>;
}
export function Calendar(props: CalendarProps) { return <CalendarPanel {...props} component="Calendar" />; }
