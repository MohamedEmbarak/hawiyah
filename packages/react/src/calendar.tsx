'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { ComponentPropsWithRef, ReactNode, RefObject } from 'react';
import { getDateViolation, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate } from '@hawiyah/core';
import type { CalendarDayState, CalendarSystem, HeadingLevel, WeekdayFormat } from '@hawiyah/core';
import { fillText, getCalendarDayName, getCalendarKeyTarget, getCalendarMonthChoices, getCalendarPage, getCalendarStep, getCalendarView, getRefusalRule, getSupportedRangeText, hasText, observeDisplayedMonths } from '@hawiyah/core/internal';
import type { CalendarCell, CalendarMonthChoices, DateRangeChoice, DateRangeRules } from '@hawiyah/core/internal';
import { Button } from './button.js';
import { Icon } from './icon.js';
import { Tooltip } from './tooltip.js';
import { cx, descriptionIds, headingTag, ownText, rootLabel, sharedText, text, useControllable, useRootRef } from './shared.js';
import type { RootName } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export function dateMessage(message: string) {
  return message.split(/([0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2})/u).map((part, index) =>
    /^[0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2}$/u.test(part) ? <bdi key={index} dir="ltr">{part}</bdi> : part);
}

/** What a calendar takes alone, for a range and in a picker. */
export interface CalendarViewProps {
  min?: string; max?: string;
  /** BCP 47 tag for the month, weekday and date names that Intl prints. */
  locale?: string; weekStartsOn?: number;
  /** Length of the weekday names above the days (default 'short'). A screen reader always gets the full names. */
  weekdayFormat?: WeekdayFormat;
  /** Days that cannot be chosen, beside those of `isDateDisabled`: Gregorian ISO dates, and days of the week from 0 for Sunday. */
  disabledDates?: readonly string[]; disabledWeekdays?: readonly number[];
  /** Why a day cannot be chosen, shown when the reader tries to; `{date}` stands for the full date. Required as soon as a day can be unavailable. */
  unavailableMessage?: string;
  previousLabel?: string; nextLabel?: string;
  /** Names of a select for the month and of one for the year. The two are shown when both names are given. */
  monthLabel?: string; yearLabel?: string;
  /** Name of the information about the supported range. Required with the Umm al-Qura calendar, as `unsupportedMessage` is. */
  supportedRangeLabel?: string;
  /** Announced while the Umm al-Qura calendar cannot show the value. */
  unsupportedMessage?: string;
  /** Accessible name of a day. Without it the full date. */
  getDayLabel?: string | ((value: string, day: CalendarDayState) => string);
  /** The application still looks up which days are free: no day can be chosen, and `loadingMessage` says so. */
  loading?: boolean; loadingMessage?: string;
  /** Content below the number of a day. It is not interactive and no part of the name of the day. */
  renderDay?: (day: CalendarDayState) => ReactNode;
  /** A legend or another text below the days. */
  footer?: ReactNode;
}
/** What a calendar in a page takes, whether it holds a day or a range. */
export interface CalendarBaseProps extends CalendarViewProps, Omit<ComponentPropsWithRef<'section'>, 'defaultValue' | 'onChange'> {
  /** An ISO date in the first shown month. */
  month?: string; defaultMonth?: string; onMonthChange?: (month: string) => void;
  calendar?: CalendarSystem; disabled?: boolean; readOnly?: boolean;
  /** Level of the month heading, 1 to 6 (default 3). */
  headingLevel?: HeadingLevel;
}
export type CalendarProps = CalendarBaseProps & RootName & {
  value?: string; defaultValue?: string; onValueChange?: (value: string) => void;
  name?: string; form?: string;
  isDateDisabled?: (value: string) => boolean;
  /** The reason for one day. It is used instead of `unavailableMessage` when it returns a text. */
  getUnavailableMessage?: (value: string) => string;
  /** Said once after the reader chose a day. */
  getSelectedMessage?: (value: string) => string;
  /** One month, or two side by side (default 1). */
  visibleMonths?: 1 | 2;
};

/** Moves the focus to the day in the tab order. */
const focusTabStop = (root: HTMLElement, options?: FocusOptions) => root.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]')?.focus(options);
interface CalendarPanelProps extends CalendarBaseProps, Omit<DateRangeRules, 'disabledDates' | 'disabledWeekdays'> {
  /** The component whose texts the calendar reads and reports, and the name of its text for the calendar. */
  component: string; label?: string; labelName?: string;
  visibleMonths?: 1 | 2;
  getUnavailableMessage?: (value: string, start?: string) => string;
  /** What is chosen, as one text, and the day of it that the months and the tab stop follow. */
  chosen: string; anchor: string;
  /** In a range calendar the choice, and the day up to which it is shown. */
  range?: DateRangeChoice; reached?: string;
  /** A free day was pressed. Returns what is chosen then, nothing while a range waits for its last day, and false when the day is not possible after all. */
  onChoose: (date: string) => string | undefined | false;
  /** What the status says about the choice the reader made, and what it asks for while one is under way. */
  chosenMessage?: string; prompt?: string;
  /** Tells a component that holds the month which day of it has the focus. */
  onDayFocus?: (date: string) => void;
  /** Puts the value back with the form of `field`, else of the calendar, and returns it with its day. */
  onReset?: () => { chosen: string; anchor: string }; field?: RefObject<HTMLInputElement | null>;
}
/** The calendar of Calendar, RangeCalendar and the pickers. Internal: not exported from index.ts. */
export function CalendarPanel({ component, label, labelName = 'label', chosen, anchor, range, reached, minDays, maxDays, allowUnavailable, onChoose, chosenMessage, prompt, onDayFocus, onReset, field, month, defaultMonth, onMonthChange, min, max, locale, calendar: ownCalendar, weekStartsOn = 0, weekdayFormat, isDateDisabled, disabledDates, disabledWeekdays, unavailableMessage, getUnavailableMessage, disabled, readOnly, loading, loadingMessage, previousLabel, nextLabel, monthLabel, yearLabel, supportedRangeLabel, unsupportedMessage, getDayLabel, visibleMonths = 1, renderDay, footer, headingLevel, className, ref, children, ...props }: CalendarPanelProps) {
  const Heading = headingTag(headingLevel, 3);
  const calendar = sharedText(component, 'calendar', ownCalendar) ?? 'gregory', hijri = calendar === 'islamic-umalqura', whenHijri = "calendar is 'islamic-umalqura'";
  const rules = { calendar, min, max, isDateDisabled, disabledDates, disabledWeekdays, minDays, maxDays, allowUnavailable }, rule = getRefusalRule(rules);
  const tag = text(component, 'locale', locale);
  const names = {
    label: rootLabel(component, props, label, labelName),
    previous: text(component, 'previousLabel', previousLabel), next: text(component, 'nextLabel', nextLabel),
    range: hijri ? text(component, 'supportedRangeLabel', supportedRangeLabel, whenHijri) : undefined,
    unsupported: hijri ? text(component, 'unsupportedMessage', unsupportedMessage, whenHijri) : undefined,
    unavailable: rule ? text(component, 'unavailableMessage', unavailableMessage, rule) : undefined,
    loading: loading ? text(component, 'loadingMessage', loadingMessage, 'loading is true') : undefined,
    // One of the two asks for the selects, so a provider that holds both for other components never adds them.
    month: hasText(monthLabel) || hasText(yearLabel) ? text(component, 'monthLabel', monthLabel, 'yearLabel is given') : undefined,
    year: hasText(monthLabel) || hasText(yearLabel) ? text(component, 'yearLabel', yearLabel, 'monthLabel is given') : undefined,
    day: ownText(component, 'getDayLabel', getDayLabel),
  };
  const generated = useId(), id = props.id ?? generated, monthId = `${id}-month`;
  const [root, assignRoot] = useRootRef<HTMLElement>(ref, focusTabStop);
  const quiet = useRef(false);
  const firstMonth = (date: string) => defaultMonth ?? (isDateInRange(date, min, max) ? date : undefined);
  const [visibleMonth, setMonth] = useControllable<string | undefined>(month, firstMonth(anchor), next => { if (next && !quiet.current) onMonthChange?.(next); });
  // The day that had the focus last. Without one the view finds the tab stop: the chosen day, when it can be chosen.
  const [focused, setFocused] = useState<string | undefined>(undefined);
  const [displayedMonths, setDisplayed] = useState<number | undefined>(undefined), displayed = visibleMonths === 2 ? displayedMonths ?? 2 : 1;
  const view = tag === undefined ? undefined : getCalendarView({ ...rules, locale: tag, month: visibleMonth, value: anchor, range, reached, weekStartsOn, weekdayFormat, months: visibleMonths, displayed, focused, disabled, loading });
  const first = view?.months[0]!.first ?? '';
  /** Asks for another month, from the one asked for last: two presses in one task move two months. */
  const show = (find: (shown: string) => string | undefined) => setMonth(held => {
    const shown = held && isDateInRange(held) ? held : first, next = view && find(shown);
    return next !== undefined && getCalendarPage(next, shown, { calendar }) !== undefined ? next : held;
  });
  /** Moves the months without a report: they follow a value, or remember the day that has the focus. */
  const follow = (date: string | undefined) => { quiet.current = true; setMonth(date); quiet.current = false; };
  // What the status says about one press. It goes with another value, another month and the end of a choice of two days.
  const [message, setMessage] = useState<{ reason?: string; chosen?: string; month: string; start?: string } | undefined>(undefined);
  const said = view && message && message.start === range?.pending && (message.chosen ?? chosen) === chosen && getCalendarPage(message.month, first, { calendar }) === undefined ? message : undefined;
  useEffect(() => { if (message && !said) setMessage(undefined); });
  const buttons = useRef(new Map<string, HTMLButtonElement>()), inGrid = useRef(false);
  // A day that gets the focus as soon as its month is there. `asked` until the application has had one render to show it.
  const wanted = useRef<{ date: string; asked: boolean } | undefined>(undefined);
  const known = useRef(chosen);
  useEffect(() => {
    if (known.current === chosen) return;
    known.current = chosen;
    // A value of the application is the new tab stop, also under a controlled month; the months follow only a day inside min and max that they do not show.
    setFocused(undefined);
    if (month === undefined && isDateInRange(anchor, min, max) && (!view || displayed === 1 || getCalendarPage(anchor, first, { calendar, displayed }) !== undefined)) follow(anchor);
  }, [chosen]);
  useFormReset({ get current() { return onReset ? field?.current ?? root.current : null; } }, () => {
    const back = onReset!(); known.current = back.chosen; setFocused(undefined); setMessage(undefined);
    // The first month again, without one the month of today; a bound value that takes the default back does not move it.
    if (month !== undefined) return;
    const start = firstMonth(back.anchor) ?? (tag === undefined ? undefined : getCalendarView({ min, max, locale: tag, calendar }).months[0]!.first);
    if (view && start) show(() => start); else follow(start);
  });
  useEffect(() => {
    if (!root.current) return;
    const observer = observeDisplayedMonths(root.current, setDisplayed);
    return () => observer.destroy();
  }, [view?.months.length]);
  function goTo(date: string) {
    const page = getCalendarPage(date, first, { calendar, displayed });
    if (page === undefined) { buttons.current.get(date)?.focus(); return; }
    wanted.current = { date, asked: true }; setMessage(undefined); show(() => page);
  }
  // Another calendar system shows other days: the one that has the focus stays in view and keeps it.
  const system = useRef(calendar);
  useEffect(() => { if (system.current === calendar) return; system.current = calendar; if (view && inGrid.current && focused) goTo(focused); }, [calendar]);
  useEffect(() => {
    const waiting = wanted.current, button = waiting && buttons.current.get(waiting.date);
    if (button) { wanted.current = undefined; button.focus(); return; }
    if (waiting?.asked) { waiting.asked = false; return; }
    // The day with the focus went with its month: the tab stop takes the focus, so that the keyboard stays in the calendar.
    const page = root.current?.ownerDocument;
    if (inGrid.current && page && (!page.activeElement || page.activeElement === page.body)) { wanted.current = undefined; focusTabStop(root.current!); }
  });
  if (!view || tag === undefined) return <section {...props} ref={assignRoot} id={id} className={cx('hw-calendar', className)} aria-label={names.label} data-calendar={calendar}>{children}</section>;
  const fullDate = (date: string) => getCalendarDayName(date, { locale: tag, calendar });
  const choices = names.month !== undefined && names.year !== undefined ? getCalendarMonthChoices({ month: first, locale: tag, calendar, min, max }) : undefined;
  const turn = (find: (shown: string) => string | undefined) => { setFocused(undefined); setMessage(undefined); show(find); };
  function press({ day, refused }: CalendarCell, button: HTMLButtonElement) {
    // Safari gives a pressed button no focus.
    button.focus();
    if (readOnly || loading) return;
    const next = refused ? false : onChoose(day.value), start = range?.pending;
    if (next === false) { setMessage({ reason: day.value, month: first, start }); return; }
    if (next !== undefined) { known.current = next; setMessage({ chosen: next, month: day.outside ? day.value : first }); }
    if (day.outside) show(() => day.value);
  }
  function reasonFor(date: string) {
    const own = getUnavailableMessage?.(date, range?.pending);
    return hasText(own) ? own : names.unavailable && fillText(component, 'unavailableMessage', names.unavailable, { date: fullDate(date) });
  }
  const unsupported = (range ? range.value : [anchor]).some(date => isDateInRange(date) && !isCalendarDateSupported(date, calendar));
  const news = loading ? names.loading : said?.reason !== undefined ? reasonFor(said.reason) : prompt ?? (said?.chosen !== undefined ? chosenMessage : undefined) ?? (unsupported ? names.unsupported : undefined);
  const chooser = (part: 'month' | 'year', name: string | undefined, options: (CalendarMonthChoices['years'][number] & { disabled?: boolean })[]) =>
    <select className={`hw-select hw-calendar-${part}-select`} data-size="sm" aria-label={name} form="" value={first} disabled={disabled} onChange={event => { const target = event.currentTarget.value; turn(() => target); }}>
      {options.map(option => <option key={option.label} value={option.value} disabled={option.disabled}>{option.label}</option>)}
    </select>;
  // `disabled` would take the focus from the button that has just shown the last month.
  const monthButton = (way: 'previous' | 'next', allowed: boolean) =>
    <Button variant="ghost" className={way === 'next' ? 'hw-calendar-next' : 'hw-calendar-prev'} aria-label={names[way]} disabled={disabled} aria-disabled={(!disabled && !allowed) || undefined} onClick={() => turn(shown => getCalendarStep(shown, way, { calendar, min, max, displayed }))}><Icon name={way === 'next' ? 'arrow-right-01' : 'arrow-left-01'} size="md" /></Button>;
  function dayButton(cell: CalendarCell, column: number) {
    const { day, refused, tabStop } = cell;
    return <button type="button" className="hw-calendar-day" data-date={day.value} data-outside={day.outside || undefined} data-content={renderDay ? true : undefined}
      aria-label={names.day?.(day.value, day) || fullDate(day.value)} aria-current={day.today ? 'date' : undefined} aria-disabled={(refused && !day.disabled) || undefined} disabled={day.disabled} tabIndex={tabStop ? 0 : -1}
      ref={node => { if (node) buttons.current.set(day.value, node); else buttons.current.delete(day.value); }}
      onFocus={() => {
        inGrid.current = true; wanted.current = undefined; setFocused(day.value); setMessage(held => held?.reason !== undefined && held.reason !== day.value ? undefined : held);
        // The month is remembered by the day, so that another calendar system shows the month of this day.
        if (!day.outside) { const shown = column ? moveCalendarDate(day.value, -column, 'month', calendar) : day.value; follow(shown); onDayFocus?.(shown); }
      }}
      onBlur={() => { inGrid.current = false; wanted.current = undefined; }}
      onClick={event => press(cell, event.currentTarget)}
      onKeyDown={event => {
        const target = getCalendarKeyTarget(day.value, event, { calendar, min, max, weekStartsOn, rtl: getDirection(event.currentTarget) === 'rtl' });
        if (target === undefined) return;
        event.preventDefault(); goTo(target);
      }}>{renderDay ? <><span className="hw-calendar-day-number">{day.label}</span><span className="hw-calendar-day-content">{renderDay(day)}</span></> : day.label}</button>;
  }
  // The name of the region for keys is the name of the calendar and the month. Inside it there are only controls and live
  // regions, because a screen reader reads no other text there.
  const name = hasText(props['aria-labelledby']) ? props['aria-labelledby'] : names.label ? id : undefined;
  return <section {...props} ref={assignRoot} id={id} className={cx('hw-calendar', range && 'hw-range-calendar', className)} aria-label={names.label} data-calendar={calendar} data-months={visibleMonths}>
    <div className="hw-calendar-months" role="application" aria-labelledby={descriptionIds(name, monthId)}>
      {view.months.map((shown, index) => { const headingId = index ? `${monthId}-${index + 1}` : monthId; return <div key={index} className="hw-calendar-month">
        <header className="hw-calendar-header">
          {index === 0 && monthButton('previous', view.hasPrevious)}
          <div className="hw-calendar-heading">
            <Heading id={headingId} className={choices && index === 0 ? 'hw-sr-only' : undefined} aria-live="polite" aria-atomic="true">{shown.label}</Heading>
            {choices && index === 0 && <>{chooser('month', names.month, choices.months)}{chooser('year', names.year, choices.years)}</>}
            {hijri && index === 0 && <Tooltip className="hw-calendar-info" content={getSupportedRangeText(names.range)}><span tabIndex={0} role="img" className="hw-calendar-info-icon hw-tooltip-trigger" aria-label={names.range}><Icon name="information-circle" /></span></Tooltip>}
          </div>
          {index === 0 && monthButton('next', view.hasNext)}
        </header>
        <table className="hw-calendar-grid" role="grid" aria-multiselectable={range ? true : undefined} aria-readonly={readOnly || undefined} aria-busy={loading || undefined} aria-labelledby={headingId}>
          <thead><tr>{view.weekdays.map(({ text: visible, compact, texts, name: full }) => <th key={full} scope="col">{visible === full && !compact ? visible : <><span className="hw-calendar-weekday" aria-hidden="true">{compact ? <><span data-names={texts}>{visible}</span><span className="hw-calendar-weekday-compact">{compact}</span></> : visible}</span><span className="hw-sr-only">{full}</span></>}</th>)}</tr></thead>
          {/* A week is keyed by its first day: a day keeps its element, and the focus with it, when another calendar system puts its week in another row. */}
          <tbody>{shown.weeks.map(week => <tr key={week[0]!.day.value}>{week.map(cell => cell.empty ? <td key={cell.day.value} role="gridcell" /> : <td key={cell.day.value} role="gridcell" aria-selected={cell.day.selected} data-range={cell.day.range} data-preview={cell.preview}>{dayButton(cell, index)}</td>)}</tr>)}</tbody>
        </table>
      </div>; })}
    </div>
    <p className="hw-calendar-message" role="status">{news && <>{loading && <span className="hw-spinner" data-size="sm" aria-hidden="true" />}{dateMessage(news)}</>}</p>
    {hasText(footer) && <div className="hw-calendar-footer">{footer}</div>}
    {children}
  </section>;
}
export function Calendar({ value, defaultValue = '', onValueChange, name, form, getSelectedMessage, ...props }: CalendarProps) {
  const [selected, select] = useControllable(value, defaultValue, onValueChange), field = useRef<HTMLInputElement | null>(null);
  const { min, max, isDateDisabled, disabledDates, disabledWeekdays } = props, calendar = sharedText('Calendar', 'calendar', props.calendar) ?? 'gregory';
  const submitted = getDateViolation(selected, { calendar, min, max, isDateDisabled, disabledDates, disabledWeekdays }) === '' ? selected : '';
  return <CalendarPanel {...props} component="Calendar" chosen={selected} anchor={selected} onChoose={date => { select(date); return date; }} chosenMessage={selected ? getSelectedMessage?.(selected) : undefined} field={field} onReset={() => { select(defaultValue); return { chosen: defaultValue, anchor: defaultValue }; }}>
    {/* A form never submits a date that the calendar would not let the reader choose. */}
    {(name !== undefined || form !== undefined) && <input ref={field} type="hidden" name={name} form={form} value={submitted} disabled={props.disabled} />}
  </CalendarPanel>;
}
