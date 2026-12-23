'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { formatCalendarDate, getDateViolation, isCalendarDateSupported, isDateInRange } from '@hawiyah/core';
import type { CalendarSystem, HeadingLevel } from '@hawiyah/core';
import { fillText, getRefusalRule, hasText, isDisabled, normalizeHeadingLevel, setOwnValidity } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { TextField } from './text-field.js';
import type { TextFieldProps } from './text-field.js';
import { DialogPanel } from './dialog.js';
import { assignRef, cx, FieldLayout, sharedText, text, useControllable } from './shared.js';
import type { FieldName } from './shared.js';
import { useFormReset } from './expanded-shared.js';
import { dateMessage, CalendarPanel } from './calendar.js';
import type { CalendarViewProps } from './calendar.js';

interface DatePickerBaseProps extends CalendarViewProps, Omit<TextFieldProps, keyof CalendarViewProps | 'type' | 'value' | 'defaultValue' | 'onChange' | 'label'> { value?: string; defaultValue?: string; onValueChange?: (value: string) => void; /** Controlled. */ calendar?: CalendarSystem; /** The first calendar; without it the one of HawiyahProvider, else the Gregorian. */ defaultCalendar?: CalendarSystem; onCalendarChange?: (calendar: CalendarSystem) => void; calendarLabel?: string; openLabel?: string; closeLabel?: string; invalidMessage: string; /** One month in the dialog, or two side by side (default 1). */ visibleMonths?: 1 | 2; /** Level of the dialog title, 1 to 6 (default 2); the month heading is one level below it. */ headingLevel?: HeadingLevel }
/** The calendar switch and its three texts, which are required unless `calendarSwitchable` is false. */
type DatePickerSwitch = { calendarSwitchable?: boolean; calendarSystemLabel?: string; gregorianLabel?: string; hijriLabel?: string };
/** `unavailableMessage` is required with `isDateDisabled`, `disabledDates` or `disabledWeekdays`: it is the error of a typed date too. `getUnavailableMessage` gives the reason for one day. */
export type DatePickerProps = DatePickerBaseProps & DatePickerSwitch & FieldName & { isDateDisabled?: (value: string) => boolean; getUnavailableMessage?: (value: string) => string };
export function DatePicker({ value, defaultValue = '', onValueChange, min, max, locale, calendar: controlledCalendar, defaultCalendar, onCalendarChange, calendarSwitchable = true, calendarSystemLabel, gregorianLabel, hijriLabel, supportedRangeLabel, weekStartsOn, weekdayFormat, isDateDisabled, disabledDates, disabledWeekdays, visibleMonths, monthLabel, yearLabel, loading, loadingMessage, renderDay, footer, calendarLabel, openLabel, previousLabel, nextLabel, closeLabel, unavailableMessage, getUnavailableMessage, invalidMessage, unsupportedMessage, getDayLabel, headingLevel, label, hint, error, ref, className, name, onKeyDown, onFocus, onBlur, ...props }: DatePickerProps) {
  const refusal = { isDateDisabled, disabledDates, disabledWeekdays }, rule = getRefusalRule(refusal);
  const copy = { calendar: text('DatePicker', 'calendarLabel', calendarLabel), open: text('DatePicker', 'openLabel', openLabel), system: calendarSwitchable ? text('DatePicker', 'calendarSystemLabel', calendarSystemLabel, 'calendarSwitchable is true') : undefined, gregorian: calendarSwitchable ? text('DatePicker', 'gregorianLabel', gregorianLabel, 'calendarSwitchable is true') : undefined, hijri: calendarSwitchable ? text('DatePicker', 'hijriLabel', hijriLabel, 'calendarSwitchable is true') : undefined, invalid: text('DatePicker', 'invalidMessage', invalidMessage), unsupported: text('DatePicker', 'unsupportedMessage', unsupportedMessage), unavailable: rule ? text('DatePicker', 'unavailableMessage', unavailableMessage, rule) : undefined };
  if (!hasText(props['aria-label']) && !hasText(props['aria-labelledby'])) text('DatePicker', 'label', label);
  const tag = text('DatePicker', 'locale', locale);
  // Without a calendar of its own the field follows the provider, until the reader chooses one.
  const [chosenCalendar, setCalendar] = useControllable<CalendarSystem | undefined>(controlledCalendar, defaultCalendar, next => { if (next) onCalendarChange?.(next); });
  const calendar = sharedText('DatePicker', 'calendar', chosenCalendar) ?? 'gregory';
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
  // Whether a typed date is free is known when the application has looked it up.
  const violation = getDateViolation(draft, { min, max, calendar, ...(loading ? {} : refusal) }); const invalid = violation !== '';
  const reason = violation === 'unavailable' ? getUnavailableMessage?.(draft) : undefined;
  const message = violation === 'invalid' ? copy.invalid : violation === 'unsupported' ? copy.unsupported : violation === 'unavailable' ? hasText(reason) ? reason : copy.unavailable && tag !== undefined ? fillText('DatePicker', 'unavailableMessage', copy.unavailable, { date: formatCalendarDate(draft, { locale: tag, calendar, dateStyle: 'full' }) }) : copy.unavailable : undefined;
  const displayed = tag !== undefined && !editing && draft && !invalid && isCalendarDateSupported(draft, calendar) ? formatCalendarDate(draft, { locale: tag, calendar, dateStyle: 'medium' }) : draft;
  // A layout effect: the text field reads the validity in its effect of the same render.
  useLayoutEffect(() => { setOwnValidity(input.current, invalid ? message ?? ' ' : ''); }, [invalid, message]);
  const blocked = () => props.disabled || props.readOnly || !input.current || isDisabled(input.current);
  const shownDate = isDateInRange(selected) ? selected : '';
  const show = () => { if (!blocked()) { setMonth(isDateInRange(selected, min, max) ? selected : undefined); setOpening(count => count + 1); setOpen(true); } };
  const commit = (date: string) => { const canonical = !date || isDateInRange(date); setDraft(canonical && value !== undefined ? value : date); if (canonical) select(date); };
  return <FieldLayout label={label} hint={hint} error={error || (message ? dateMessage(message) : undefined)} errorRole={!error && message ? 'alert' : undefined} required={props.required} controlId={props.id ?? id} className={cx('hw-date-picker', className)} data-months={visibleMonths === 2 ? 2 : undefined}>
    <div className="hw-date-picker-control">
      <TextField {...props} ref={node => { input.current = node; assignRef(ref, node); }} type="text" min={min} max={max} inputMode="text" aria-haspopup="dialog" aria-controls={dialogId} aria-invalid={error || invalid ? true : props['aria-invalid']} aria-describedby={[props['aria-describedby'], formatted ? formattedId : undefined].filter(Boolean).join(' ') || undefined} value={displayed} onFocus={event => { if (!blocked()) { event.currentTarget.value = draft; event.currentTarget.select(); setEditing(true); } onFocus?.(event); }} onBlur={event => { setEditing(false); onBlur?.(event); }} onChange={event => { if (!blocked()) commit(event.currentTarget.value); }} onKeyDown={event => { onKeyDown?.(event); if (!event.defaultPrevented && !event.nativeEvent.isComposing && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.key === 'ArrowDown' && !blocked()) { event.preventDefault(); show(); } }} />
    <DialogPanel component="DatePicker" ref={dialog} id={dialogId} open={open} onOpenChange={next => { if (!next || !blocked()) setOpen(next); }} title={copy.calendar} headingLevel={headingLevel} closeLabel={closeLabel} trigger={<Button className="hw-date-picker-trigger" variant="ghost" disabled={props.disabled || props.readOnly} aria-label={copy.open} aria-controls={dialogId} aria-expanded={open} onClick={show}><span className="hw-date-picker-icon" aria-hidden="true" /></Button>}>
      {calendarSwitchable && <div className="hw-calendar-options"><div className="hw-calendar-system hw-calendar-switch" role="radiogroup" aria-label={copy.system} data-calendar={calendar}>{(['gregory', 'islamic-umalqura'] as const).map(system => <label key={system}><input type="radio" name={`${id}-calendar-system`} form="" value={system} checked={calendar === system} disabled={props.disabled || props.readOnly} onChange={() => { setCalendar(system); if (isDateInRange(selected, min, max)) setMonth(selected); }} /><span>{system === 'gregory' ? copy.gregorian : copy.hijri}</span></label>)}</div>
      </div>}
      <CalendarPanel component="DatePicker" labelName="calendarLabel" key={opening} disabled={props.disabled} readOnly={props.readOnly} chosen={shownDate} anchor={shownDate} onChoose={date => { if (!blocked()) { commit(date); setOpen(false); } return date; }} month={month} onMonthChange={setMonth} onDayFocus={setMonth} min={min} max={max} calendar={calendar} locale={locale} weekStartsOn={weekStartsOn} weekdayFormat={weekdayFormat} {...refusal} unavailableMessage={unavailableMessage} getUnavailableMessage={getUnavailableMessage} label={copy.calendar} previousLabel={previousLabel} nextLabel={nextLabel} monthLabel={monthLabel} yearLabel={yearLabel} visibleMonths={visibleMonths} supportedRangeLabel={supportedRangeLabel} unsupportedMessage={unsupportedMessage} getDayLabel={getDayLabel} loading={loading} loadingMessage={loadingMessage} renderDay={renderDay} footer={footer} headingLevel={normalizeHeadingLevel(headingLevel, 2, 1)} />
    </DialogPanel>
    </div>
    <input type="hidden" name={name} form={props.form} disabled={props.disabled} value={isDateInRange(selected) ? selected : ''} />
    <output id={formattedId} htmlFor={props.id ?? id} className="hw-sr-only hw-date-picker-value" aria-live="polite" aria-atomic="true" hidden={!formatted}>{formatted}</output>
  </FieldLayout>;
}
