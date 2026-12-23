'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { formatCalendarDate, getCalendarMonth, getDateViolation, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from '@hawiyah/core';
import type { CalendarSystem, HeadingLevel } from '@hawiyah/core';
import { hasText, isDisabled, normalizeHeadingLevel, setOwnValidity } from '@hawiyah/core/internal';
import { Button, TextField } from './forms.js';
import type { TextFieldProps } from './forms.js';
import { Dialog, Tooltip } from './interactive.js';
import { assignRef, cx, FieldLayout, headingTag, rootLabel, text, useControllable } from './shared.js';
import type { FieldName, RootName } from './shared.js';
import { useFormReset } from './expanded-shared.js';

function dateMessage(message: string) {
  return message.split(/([0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2})/u).map((part, index) =>
    /^[0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2}$/u.test(part) ? <bdi key={index} dir="ltr">{part}</bdi> : part);
}

interface CalendarBaseProps extends Omit<ComponentPropsWithRef<'section'>, 'defaultValue' | 'onChange'> {
  value?: string; defaultValue?: string; onValueChange?: (value: string) => void;
  /** An ISO date in the shown month. */
  month?: string; defaultMonth?: string; onMonthChange?: (month: string) => void;
  /** BCP 47 tag for the month, weekday and date names that Intl prints. */
  min?: string; max?: string; locale: string; weekStartsOn?: number;
  isDateDisabled?: (value: string) => boolean; disabled?: boolean; readOnly?: boolean;
  previousLabel: string; nextLabel: string; getDayLabel?: (value: string) => string;
  name?: string; form?: string;
  /** Level of the month heading, 1 to 6 (default 3). */
  headingLevel?: HeadingLevel;
}
/** `rangeLabel` names the supported-range information and `unsupportedMessage` announces a value the Umm al-Qura calendar cannot show; both are required with that calendar. */
export type CalendarProps = CalendarBaseProps & RootName & ({ calendar?: 'gregory'; rangeLabel?: string; unsupportedMessage?: string } | { calendar?: CalendarSystem; rangeLabel: string; unsupportedMessage: string });
export function Calendar({ value, defaultValue = '', onValueChange, month, defaultMonth, onMonthChange, min, max, locale, calendar = 'gregory', weekStartsOn = 0, isDateDisabled, disabled, readOnly, label, previousLabel, nextLabel, rangeLabel, unsupportedMessage, getDayLabel, name, form, headingLevel, className, ...props }: CalendarProps) {
  const Heading = headingTag(headingLevel, 3);
  const tag = text('Calendar', 'locale', locale); const names = { label: rootLabel('Calendar', props, label), previous: text('Calendar', 'previousLabel', previousLabel), next: text('Calendar', 'nextLabel', nextLabel), range: calendar === 'islamic-umalqura' ? text('Calendar', 'rangeLabel', rangeLabel, "calendar is 'islamic-umalqura'") : undefined, unsupported: calendar === 'islamic-umalqura' ? text('Calendar', 'unsupportedMessage', unsupportedMessage, "calendar is 'islamic-umalqura'") : undefined };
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
  if (!model || tag === undefined) return <section {...props} className={cx('hw-calendar', className)} aria-label={names.label} data-calendar={calendar}>{hidden}</section>;
  const fullLabel = (date: string) => getDayLabel?.(date) ?? (isCalendarDateSupported(date, calendar) ? formatCalendarDate(date, { locale: tag, calendar, dateStyle: 'full' }) : date);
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
  return <section {...props} className={cx('hw-calendar', className)} aria-label={names.label} data-calendar={calendar}>
    <header className="hw-calendar-header"><Button variant="ghost" className="hw-calendar-prev" aria-label={names.previous} disabled={disabled || !model.hasPrevious} onClick={() => turn('previous')}><span className="hw-icon" data-icon="arrow-left-01" data-directional="true" data-size="md" aria-hidden="true" /></Button><div className="hw-calendar-heading"><Heading id={`${id}-month`} aria-live="polite">{model.label}</Heading>{calendar === 'islamic-umalqura' && <Tooltip className="hw-calendar-info" content={[names.range, `\u2066${UMALQURA_MIN_DATE} – ${UMALQURA_MAX_DATE}\u2069`].filter(Boolean).join(' ')}><span tabIndex={0} role="img" className="hw-calendar-info-icon hw-tooltip-trigger" aria-label={names.range}>i</span></Tooltip>}</div><Button variant="ghost" className="hw-calendar-next" aria-label={names.next} disabled={disabled || !model.hasNext} onClick={() => turn('next')}><span className="hw-icon" data-icon="arrow-right-01" data-directional="true" data-size="md" aria-hidden="true" /></Button></header>
    <table role="grid" aria-readonly={readOnly || undefined} aria-labelledby={`${id}-month`} className="hw-calendar-grid"><thead><tr>{model.weekdays.map((day, index) => <th key={index} scope="col">{day}</th>)}</tr></thead><tbody>{Array.from({ length: 6 }, (_, row) => <tr key={row}>{model.days.slice(row * 7, row * 7 + 7).map(day => <td key={day.value} role="gridcell" aria-selected={day.selected}><button type="button" className="hw-calendar-day" data-date={day.value} data-outside={day.outside || undefined} aria-label={fullLabel(day.value)} aria-current={day.today ? 'date' : undefined} disabled={unavailable(day.value)} tabIndex={focusValue === day.value ? 0 : -1} ref={node => { if (node) buttons.current.set(day.value, node); else buttons.current.delete(day.value); }} onFocus={() => setFocused(day.value)} onClick={() => { if (!readOnly) { select(day.value); setFocused(day.value); if (day.outside) setMonth(day.value); } }} onKeyDown={event => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) { event.preventDefault(); navigate(day.value, event.key, event.shiftKey, getDirection(event.currentTarget)); } }}>{day.label}</button></td>)}</tr>)}</tbody></table>
    <p role="status" className="hw-sr-only">{selected && !isCalendarDateSupported(selected, calendar) && names.unsupported ? dateMessage(names.unsupported) : null}</p>
    {hidden}
  </section>;
}
interface DatePickerBaseProps extends Omit<TextFieldProps, 'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'label'> { value?: string; defaultValue?: string; onValueChange?: (value: string) => void; min?: string; max?: string; locale: string; calendar?: CalendarSystem; defaultCalendar?: CalendarSystem; onCalendarChange?: (calendar: CalendarSystem) => void; rangeLabel: string; weekStartsOn?: number; calendarLabel: string; openLabel: string; previousLabel: string; nextLabel: string; closeLabel: string; unsupportedMessage: string; invalidMessage: string; getDayLabel?: (value: string) => string; /** Level of the dialog title, 1 to 6 (default 2); the month heading is one level below it. */ headingLevel?: HeadingLevel }
/** The calendar switch and its three texts, which are required unless `calendarSwitchable` is false. */
type DatePickerSwitch = { calendarSwitchable?: boolean; calendarSystemLabel: string; gregorianLabel: string; hijriLabel: string } | { calendarSwitchable: false; calendarSystemLabel?: string; gregorianLabel?: string; hijriLabel?: string };
/** `unavailableMessage` is required with `isDateDisabled`. */
export type DatePickerProps = DatePickerBaseProps & DatePickerSwitch & FieldName & ({ isDateDisabled?: undefined; unavailableMessage?: string } | { isDateDisabled?: (value: string) => boolean; unavailableMessage: string });
export function DatePicker({ value, defaultValue = '', onValueChange, min, max, locale, calendar: controlledCalendar, defaultCalendar = 'gregory', onCalendarChange, calendarSwitchable = true, calendarSystemLabel, gregorianLabel, hijriLabel, rangeLabel, weekStartsOn, isDateDisabled, calendarLabel, openLabel, previousLabel, nextLabel, closeLabel, unavailableMessage, invalidMessage, unsupportedMessage, getDayLabel, headingLevel, label, hint, error, ref, className, name, onKeyDown, onFocus, onBlur, ...props }: DatePickerProps) {
  const copy = { calendar: text('DatePicker', 'calendarLabel', calendarLabel), open: text('DatePicker', 'openLabel', openLabel), close: text('DatePicker', 'closeLabel', closeLabel), system: calendarSwitchable ? text('DatePicker', 'calendarSystemLabel', calendarSystemLabel, 'calendarSwitchable is true') : undefined, gregorian: calendarSwitchable ? text('DatePicker', 'gregorianLabel', gregorianLabel, 'calendarSwitchable is true') : undefined, hijri: calendarSwitchable ? text('DatePicker', 'hijriLabel', hijriLabel, 'calendarSwitchable is true') : undefined, invalid: text('DatePicker', 'invalidMessage', invalidMessage), unsupported: text('DatePicker', 'unsupportedMessage', unsupportedMessage), unavailable: isDateDisabled ? text('DatePicker', 'unavailableMessage', unavailableMessage, 'isDateDisabled is given') : undefined };
  if (!hasText(props['aria-label']) && !hasText(props['aria-labelledby'])) text('DatePicker', 'label', label);
  const tag = text('DatePicker', 'locale', locale);
  const [calendar, setCalendar] = useControllable(controlledCalendar, defaultCalendar, onCalendarChange);
  const id = useId(); const input = useRef<HTMLInputElement | null>(null); const dialog = useRef<HTMLDialogElement | null>(null);
  const [selected, select] = useControllable(value, defaultValue, onValueChange);
  const [draft, setDraft] = useState(selected); const previousValue = useRef(selected);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false); const [month, setMonth] = useState<string | undefined>(isDateInRange(selected, min, max) ? selected : undefined);
  // Each opening starts from the selected day, else from today: the calendar is remounted, so the focus memory and the month of the last opening are dropped.
  const [opening, setOpening] = useState(0);
  // A value that changes while the dialog is open moves the month when it is inside min and max, as the other adapters do.
  useEffect(() => { if (previousValue.current !== selected) { previousValue.current = selected; setDraft(selected); if (open && isDateInRange(selected, min, max)) setMonth(selected); } }, [selected]);
  useEffect(() => { if (props.disabled || props.readOnly) setOpen(false); }, [props.disabled, props.readOnly]);
  useEffect(() => { if (open) dialog.current?.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]')?.focus(); }, [open]);
  useFormReset(input, () => { select(defaultValue); setDraft(value ?? defaultValue); setEditing(false); setOpen(false); setMonth(isDateInRange(value ?? defaultValue) ? (value ?? defaultValue) : undefined); });
  const formatted = tag !== undefined && selected && isCalendarDateSupported(selected, calendar) ? formatCalendarDate(selected, { locale: tag, calendar, dateStyle: 'full' }) : '';
  const formattedId = `${props.id ?? id}-formatted`; const dialogId = `${props.id ?? id}-dialog`;
  const violation = getDateViolation(draft, { min, max, calendar, isDateDisabled }); const invalid = violation !== '';
  const message = violation === 'invalid' ? copy.invalid : violation === 'unsupported' ? copy.unsupported : violation === 'unavailable' ? copy.unavailable : undefined;
  const displayed = tag !== undefined && !editing && draft && !invalid && isCalendarDateSupported(draft, calendar) ? formatCalendarDate(draft, { locale: tag, calendar, dateStyle: 'medium' }) : draft;
  // A layout effect: the text field reads the validity in its effect of the same render.
  useLayoutEffect(() => { setOwnValidity(input.current, invalid ? message ?? ' ' : ''); }, [invalid, message]);
  const blocked = () => props.disabled || props.readOnly || !input.current || isDisabled(input.current);
  const show = () => { if (!blocked()) { setMonth(isDateInRange(selected, min, max) ? selected : undefined); setOpening(count => count + 1); setOpen(true); } };
  const commit = (date: string) => { const canonical = !date || isDateInRange(date); setDraft(canonical && value !== undefined ? value : date); if (canonical) select(date); };
  return <FieldLayout label={label} hint={hint} error={error || (message ? dateMessage(message) : undefined)} errorRole={!error && message ? 'alert' : undefined} required={props.required} controlId={props.id ?? id} className={cx('hw-date-picker', className)}>
    <div className="hw-date-picker-control">
      <TextField {...props} ref={node => { input.current = node; assignRef(ref, node); }} type="text" min={min} max={max} inputMode="text" aria-haspopup="dialog" aria-controls={dialogId} aria-invalid={error || invalid ? true : props['aria-invalid']} aria-describedby={[props['aria-describedby'], formatted ? formattedId : undefined].filter(Boolean).join(' ') || undefined} value={displayed} onFocus={event => { if (!blocked()) { event.currentTarget.value = draft; event.currentTarget.select(); setEditing(true); } onFocus?.(event); }} onBlur={event => { setEditing(false); onBlur?.(event); }} onChange={event => { if (!blocked()) commit(event.currentTarget.value); }} onKeyDown={event => { onKeyDown?.(event); if (!event.defaultPrevented && !event.nativeEvent.isComposing && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.key === 'ArrowDown' && !blocked()) { event.preventDefault(); show(); } }} />
    <Dialog ref={dialog} id={dialogId} open={open} onOpenChange={next => { if (!next || !blocked()) setOpen(next); }} title={copy.calendar} headingLevel={headingLevel} closeLabel={copy.close as string} trigger={<Button className="hw-date-picker-trigger" variant="ghost" disabled={props.disabled || props.readOnly} aria-label={copy.open} aria-controls={dialogId} aria-expanded={open} onClick={show}><span className="hw-date-picker-icon" aria-hidden="true" /></Button>}>
      {calendarSwitchable && <div className="hw-calendar-options"><div className="hw-calendar-system hw-calendar-switch" role="radiogroup" aria-label={copy.system} data-calendar={calendar}>{(['gregory', 'islamic-umalqura'] as const).map(system => <label key={system}><input type="radio" name={`${id}-calendar-system`} form="" value={system} checked={calendar === system} disabled={props.disabled || props.readOnly} onChange={() => { setCalendar(system); if (isDateInRange(selected, min, max)) setMonth(selected); }} /><span>{system === 'gregory' ? copy.gregorian : copy.hijri}</span></label>)}</div>
      </div>}
      <Calendar key={opening} disabled={props.disabled} readOnly={props.readOnly} value={isDateInRange(selected) ? selected : ''} onValueChange={date => { if (!blocked()) { commit(date); setOpen(false); } }} month={month} onMonthChange={setMonth} min={min} max={max} calendar={calendar} locale={locale} weekStartsOn={weekStartsOn} isDateDisabled={isDateDisabled} label={calendarLabel} previousLabel={previousLabel} nextLabel={nextLabel} rangeLabel={rangeLabel} unsupportedMessage={unsupportedMessage} getDayLabel={getDayLabel} headingLevel={normalizeHeadingLevel(headingLevel, 2, 1)} form="" />
    </Dialog>
    </div>
    <input type="hidden" name={name} form={props.form} disabled={props.disabled} value={isDateInRange(selected) ? selected : ''} />
    <output id={formattedId} htmlFor={props.id ?? id} className="hw-sr-only hw-date-picker-value" aria-live="polite" aria-atomic="true" hidden={!formatted}>{formatted}</output>
  </FieldLayout>;
}
