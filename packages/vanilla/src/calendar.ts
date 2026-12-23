import { getDateViolation, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate, observeFormReset } from '@hawiyah/core';
import type { CalendarDayState, CalendarSystem, HeadingLevel, WeekdayFormat } from '@hawiyah/core';
import { createCleanup, fillText, getCalendarDayName, getCalendarKeyTarget, getCalendarMonthChoices, getCalendarPage, getCalendarStep, getCalendarView, getRefusalRule, getSupportedRangeText, hasText, isDirectionalIcon, normalizeHeadingLevel, observeDisplayedMonths } from '@hawiyah/core/internal';
import type { CalendarCell, CalendarView, CleanupScope, DateRangeChoice, DateRangeRules } from '@hawiyah/core/internal';
import { createTooltip } from './tooltip.js';
import { calendarSystem, emit, ensureId, eventElement, focusOn, named, nameRoot, nativeChange, ownText, readOnly, remember, requireText, templated, text, writeOptional, writeText } from './dom.js';
import { bindSettings } from './provider.js';
import type { FocusableController } from './value-controller.js';

// Isolate displayed ISO dates from surrounding RTL prose without changing values.
export function appendDateMessage(node: HTMLElement, message: string) {
  node.replaceChildren();
  for (const part of message.split(/([0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2})/u)) {
    if (/^[0-9٠-٩]{4}-[0-9٠-٩]{2}-[0-9٠-٩]{2}$/u.test(part)) {
      const date = node.ownerDocument.createElement('bdi'); date.dir = 'ltr'; date.textContent = part; node.append(date);
    } else node.append(node.ownerDocument.createTextNode(part));
  }
}

/** Text the calendar places on the elements it creates. Each is also read from `data-hw-<kebab-name>` on the root. */
export interface CalendarTexts {
  /** Accessible name of the root, unless the markup names it with aria-label or aria-labelledby. */
  label?: string; previousLabel?: string; nextLabel?: string;
  /** Names of a select for the month and of one for the year. The two are shown when both names are given. */
  monthLabel?: string; yearLabel?: string;
  /** Status text when the value cannot be shown in the Umm al-Qura calendar. Required while the calendar is 'islamic-umalqura', as `supportedRangeLabel` is. */
  unsupportedMessage?: string;
  /** Name of the information about the supported range. */
  supportedRangeLabel?: string;
  /** Why a day cannot be chosen, shown when the reader tries to; `{date}` stands for the full date. Required as soon as a day can be unavailable. */
  unavailableMessage?: string;
  /** Said while the application still looks up which days are free. Required then. */
  loadingMessage?: string;
}
/** A BCP 47 `locale` (options.locale or data-hw-locale) is required: month and weekday names come from Intl. Without it the controller warns in development and renders nothing that Intl would produce. */
// Month and weekday names come from Intl, so a locale is required; the document language is never read and nothing falls back to a built-in or host locale.
export function calendarLocale(root: HTMLElement, locale: string | undefined, component: 'Calendar' | 'DatePicker' | 'RangeCalendar', report = true): string | undefined {
  const value = text(root, 'locale', locale);
  if (report) requireText(component, 'locale', value);
  return value;
}
/** What every calendar takes. Each text is also read from `data-hw-<kebab-name>` on the root. */
export interface CalendarViewOptions extends CalendarTexts {
  /** Optional accessible name of a day button; value is the ISO date, and day its state (data-hw-day-label="… {value}"). Without it the full date. */
  getDayLabel?: string | ((value: string, day: CalendarDayState) => string);
  /** An ISO date in the first shown month (data-hw-month). */
  month?: string;
  min?: string; max?: string; locale?: string; calendar?: CalendarSystem;
  weekStartsOn?: number; disabled?: boolean; readOnly?: boolean;
  /** Length of the weekday names above the days (default 'short'; data-hw-weekday-format). A screen reader always gets the full names. */
  weekdayFormat?: WeekdayFormat;
  /** One month, or two side by side (data-hw-visible-months). A calendar for a day shows one without it, a calendar for a range two. */
  visibleMonths?: 1 | 2;
  /** Days that cannot be chosen, beside those of isDateDisabled: Gregorian ISO dates (data-hw-disabled-dates), and days of the week from 0 for Sunday (data-hw-disabled-weekdays). The attributes hold them separated by spaces. */
  disabledDates?: readonly string[]; disabledWeekdays?: readonly number[];
  /** The application still looks up which days are free: no day can be chosen, and loadingMessage says so (data-hw-loading). */
  loading?: boolean;
  /** Content below the number of a day. It is not interactive and no part of the name of the day. */
  renderDay?: (day: CalendarDayState) => Node | string;
  /** Level of the month heading, 1 to 6 (default 3; data-hw-heading-level). */
  headingLevel?: HeadingLevel;
  /** The reader moved to another month; month is an ISO date inside it. */
  onMonthChange?: (month: string) => void;
  onCalendarChange?: (calendar: CalendarSystem) => void;
}
export interface CalendarOptions extends CalendarViewOptions {
  value?: string; name?: string;
  isDateDisabled?: (value: string) => boolean;
  /** The reason for one day. It is used instead of unavailableMessage when it returns a text. */
  getUnavailableMessage?: (value: string) => string;
  /** Said once after the reader chose a day (data-hw-selected-message="… {date}", the full date). */
  getSelectedMessage?: string | ((value: string) => string);
  onValueChange?: (value: string) => void;
  /** A day was chosen, also when it is the current value. */
  onSelect?: (value: string) => void;
}
export interface CalendarViewController extends FocusableController {
  readonly calendar: CalendarSystem;
  /** An ISO date in the first shown month. */
  readonly month: string;
  setMonth(value: string): void; setCalendar(calendar: CalendarSystem): void;
  /** Tells that the application looks up which days are free, and that it is done. */
  setLoading(loading: boolean): void;
  destroy(): void;
}
export interface CalendarController extends CalendarViewController { readonly value: string; select(value: string): void; setValue(value: string): void }

type Rules = DateRangeRules & { calendar: CalendarSystem; min?: string; max?: string };
/** What differs between a calendar for a day and one for a range. */
export interface CalendarPart {
  isDateDisabled?: (value: string, start?: string) => boolean;
  getUnavailableMessage?: (value: string, start?: string) => string;
  /** What is chosen, as one text, and the day of it that the months and the tab stop follow. */
  chosen(): string;
  anchor(): string;
  /** In a range calendar the choice, the day up to which it is shown, and the limits of a range. */
  range?(): DateRangeChoice;
  reached?(): string | undefined;
  limits?(): Pick<DateRangeRules, 'minDays' | 'maxDays' | 'allowUnavailable'>;
  /** A free day was pressed. Returns false when the day is not possible after all, else whether something is chosen now, what
   * reports it, and what follows the report of another month. */
  choose(date: string, rules: Rules): false | { complete: boolean; report?: () => void; after?: () => void };
  /** What the status says about the choice the reader made, and what it asks for while one is under way. */
  chosenMessage(name: (date: string) => string): string | undefined;
  prompt?(): string | undefined;
  /** The names under which a form submits the value, and the dates: '' where the calendar would not let the reader choose them. */
  names: readonly string[];
  submitted(rules: Rules): readonly string[];
  /** Puts the value back with the form, and returns what reports it. */
  reset(rules: Rules): () => void;
}

// Calendars nested in a DatePicker dialog: the dialog's calendarLabel already reports a missing name, so the calendar does not warn again.
export const pickerCalendars = new WeakSet<Element>();
// The picker asks its calendar to restart from the selected day at each opening; not part of the public controller.
export const pickerOpenings = new WeakMap<Element, () => void>();
// The picker writes its own texts before its calendar draws itself again; not part of the public controller.
export const pickerUpdates = new WeakMap<Element, () => void>();

const listOf = (value: string | undefined) => value?.split(/\s+/u).filter(Boolean);
/** The unavailable days of the options, else of the attributes of the root. They are read each time, because an application may change them. */
export const refusalOf = (root: HTMLElement, { disabledDates, disabledWeekdays }: Pick<CalendarViewOptions, 'disabledDates' | 'disabledWeekdays'>) => ({ disabledDates: disabledDates ?? listOf(root.dataset.hwDisabledDates), disabledWeekdays: disabledWeekdays ?? listOf(root.dataset.hwDisabledWeekdays)?.map(Number) });
export const isLoading = (root: HTMLElement, loading: boolean | undefined) => loading ?? root.dataset.hwLoading === 'true';
/** The attributes that say which days can be chosen, for an observer that draws the calendar again. */
export const dayAttributes = ['data-hw-disabled-dates', 'data-hw-disabled-weekdays', 'data-hw-loading'];

/** Writes an attribute that is not right yet, or removes it. */
function mark(element: Element, name: string, value: string | number | boolean | undefined) {
  if (value === undefined || value === false) element.removeAttribute(name);
  else if (element.getAttribute(name) !== String(value)) element.setAttribute(name, String(value));
}
/** One of the shown months. `days` are its buttons by their date. */
interface Column { root: HTMLElement; heading: HTMLElement; table: HTMLTableElement; days: Map<string, HTMLButtonElement> }

/** The calendar of createCalendar, createRangeCalendar and createDatePicker: draws the months into `root` and follows the
 * reader. `draw` starts it. Without a locale nothing is drawn and the authored root is left untouched, until another
 * `enhance` brings one. */
export function drawCalendar(scope: CleanupScope, root: HTMLElement, options: CalendarViewOptions, component: 'Calendar' | 'RangeCalendar', part: CalendarPart) {
  const document = root.ownerDocument;
  // A calendar in a DatePicker belongs to it: its texts are looked up and reported under that name.
  const picker = pickerCalendars.has(root), owner = picker ? 'DatePicker' : component, unnamed = !named(root);
  let refresh = () => {};
  if (picker) { pickerUpdates.set(root, () => refresh()); scope.add(() => pickerUpdates.delete(root)); } else bindSettings(scope, root, owner, () => refresh());
  // The DatePicker reports its own missing locale, so its nested calendar does not warn again.
  let locale = calendarLocale(root, options.locale, component, !picker);
  const say = (name: keyof CalendarTexts) => text(root, name, options[name]);
  const need = (name: keyof CalendarTexts, when: string) => { const value = say(name); return requireText(owner, name, value, when) ? value : undefined; };
  // The calendar of `enhance` counts until the reader or the application chooses one.
  let calendar = calendarSystem(root, options.calendar), chosen = false, loading: boolean | undefined;
  const rules = (): Rules => ({ calendar, min: options.min ?? root.dataset.hwMin, max: options.max ?? root.dataset.hwMax, isDateDisabled: part.isDateDisabled, ...refusalOf(root, options), ...part.limits?.() });
  const disabled = () => !!options.disabled || root.dataset.hwDisabled === 'true' || root.getAttribute('aria-disabled') === 'true';
  const readonly = () => !!options.readOnly || readOnly(root);
  const waits = () => loading ?? isLoading(root, options.loading);
  const weekStartsOn = options.weekStartsOn ?? Number(root.dataset.hwWeekStartsOn || 0);
  const count = (options.visibleMonths ?? Number(root.dataset.hwVisibleMonths || (component === 'RangeCalendar' ? 2 : 1))) === 2 ? 2 : 1;
  // The months follow only a day inside min and max.
  const inLimits = (date: string) => { const { min, max } = rules(); return isDateInRange(date, min, max) ? date : ''; };
  const firstMonth = () => { const given = options.month ?? root.dataset.hwMonth ?? ''; return isDateInRange(given) ? given : inLimits(part.anchor()); };
  // `month` is the day by which the first shown month was asked for, `first` the first day of the month that is drawn there.
  let month = firstMonth(), first = '', displayed: number = count;
  const shownDay = () => month || first;
  // The day that had the focus last. Without one the view finds the tab stop: the chosen day, when it can be chosen.
  let focused = '';
  // What the status says about one press. It goes with another value, another month and the end of a choice of two days.
  let said: { reason?: string; chosen?: string; month: string; start?: string } | undefined;

  const create = <Name extends keyof HTMLElementTagNameMap>(name: Name, className = '', parent?: Node): HTMLElementTagNameMap[Name] => { const element = document.createElement(name); if (className) element.className = className; parent?.appendChild(element); return element; };
  const icon = (name: string, size: string | undefined, parent: Node) => { const element = create('span', 'hw-icon', parent); element.dataset.icon = name; if (isDirectionalIcon(name)) element.dataset.directional = 'true'; if (size) element.dataset.size = size; element.setAttribute('aria-hidden', 'true'); };
  const fields = part.names.flatMap((name, index) => { if (!name) return []; const field = create('input'); field.type = 'hidden'; field.name = name; return [{ field, index }]; });
  /** What an element shows, so that a drawing leaves alone what is right already. */
  const shown = new WeakMap<Element, string>();
  const rewrite = (element: Element, content: unknown, write: () => void) => { const next = JSON.stringify(content); if (shown.get(element) !== next) { shown.set(element, next); write(); } };

  let parts: ReturnType<typeof build> | undefined;
  /** The day button that has the focus. */
  const activeDay = () => { const active = (root.getRootNode() as Document | ShadowRoot).activeElement; return parts?.months.contains(active) && active!.matches('.hw-calendar-day') ? active as HTMLButtonElement : undefined; };
  const buttonOf = (date: string) => parts?.columns.map(column => column.days.get(date)).find(Boolean);
  /** The day in the tab order. */
  const focus = focusOn(scope, () => parts?.months.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]'));

  function build() {
    remember(scope, root, ['id', 'role', 'aria-label', 'data-calendar', 'data-months']);
    if (!picker || say('label') !== undefined) nameRoot(root, component, say('label'));
    if (!root.hasAttribute('role') && root.localName !== 'section') root.setAttribute('role', 'region');
    const id = ensureId(scope, root, 'calendar'), level = normalizeHeadingLevel(options.headingLevel ?? root.dataset.hwHeadingLevel, 3);
    const months = create('div', 'hw-calendar-months'); months.setAttribute('role', 'application');
    const columns = Array.from({ length: count }, (_, index): Column => {
      const column = create('div', 'hw-calendar-month'), heading = create(`h${level}` as 'h3', '', create('div', 'hw-calendar-heading', create('header', 'hw-calendar-header', column)));
      heading.id = `${id}-month${index ? `-${index + 1}` : ''}`; heading.setAttribute('aria-live', 'polite'); heading.setAttribute('aria-atomic', 'true');
      const table = create('table', 'hw-calendar-grid', column); table.setAttribute('role', 'grid'); table.setAttribute('aria-labelledby', heading.id); mark(table, 'aria-multiselectable', Boolean(part.range));
      create('tr', '', create('thead', '', table)); create('tbody', '', table);
      return { root: column, heading, table, days: new Map() };
    });
    const monthButton = (way: 'previous' | 'next') => {
      const button = create('button', `hw-button hw-calendar-${way === 'next' ? 'next' : 'prev'}`); button.type = 'button'; button.dataset.variant = 'ghost'; button.dataset.size = 'md'; icon(way === 'next' ? 'arrow-right-01' : 'arrow-left-01', 'md', button);
      scope.listen(button, 'click', () => { const { min, max } = rules(); turn(from => getCalendarStep(from, way, { calendar, min, max, displayed })); });
      return button;
    };
    const chooser = (name: 'month' | 'year') => {
      const select = create('select', `hw-select hw-calendar-${name}-select`); select.dataset.size = 'sm'; select.setAttribute('form', '');
      scope.listen(select, 'change', () => { const target = select.value; turn(() => target); });
      return select;
    };
    const previous = monthButton('previous'), next = monthButton('next'), selects = { month: chooser('month'), year: chooser('year') };
    const header = columns[0]!.root.firstElementChild!; header.prepend(previous); header.append(next);
    const info = create('span', 'hw-calendar-info'), infoButton = create('span', 'hw-calendar-info-icon hw-tooltip-trigger', info), infoPanel = create('span', 'hw-tooltip', info);
    infoButton.tabIndex = 0; infoButton.dataset.hwTooltipTrigger = ''; infoButton.setAttribute('role', 'img'); icon('information-circle', undefined, infoButton); infoPanel.setAttribute('role', 'tooltip');
    const message = create('p', 'hw-calendar-message'); message.setAttribute('role', 'status');
    root.prepend(months, message); root.append(...fields.map(({ field }) => field));
    scope.add(() => { months.remove(); message.remove(); for (const { field } of fields) field.remove(); });
    const footer = root.querySelector<HTMLElement>('[data-hw-calendar-footer]'); if (footer) { remember(scope, footer, ['class']); footer.classList.add('hw-calendar-footer'); }
    const tooltip = createTooltip(info, { placement: 'top', align: 'start' }); scope.add(() => tooltip.destroy());
    scope.listen(info, 'keydown', event => { if ((event as KeyboardEvent).key === 'Escape' && !infoPanel.hidden) { event.preventDefault(); event.stopPropagation(); tooltip.close(); } });
    const dayOf = (event: Event) => eventElement(event)?.closest<HTMLButtonElement>('.hw-calendar-day');
    scope.listen(months, 'click', event => {
      const button = dayOf(event); if (!button || button.matches(':disabled')) return;
      // Safari gives a pressed button no focus.
      button.focus(); if (!readonly() && !waits()) press(button.dataset.date!, button.hasAttribute('aria-disabled'));
    });
    scope.listen(months, 'focusin', event => { const button = dayOf(event); if (button) reach(button); });
    scope.listen(months, 'keydown', event => {
      const button = dayOf(event), key = event as KeyboardEvent; if (!button || key.isComposing) return;
      const { min, max } = rules(), target = getCalendarKeyTarget(button.dataset.date!, key, { calendar, min, max, weekStartsOn, rtl: getDirection(button) === 'rtl' });
      if (target !== undefined) { key.preventDefault(); goTo(target); }
    });
    return { months, columns, previous, next, selects, info, infoButton, infoPanel, tooltip, message };
  }

  const nameOf = (date: string) => locale === undefined ? date : getCalendarDayName(date, { locale, calendar });
  const dayLabel = templated(root, 'getDayLabel', options.getDayLabel, (value: string, _day: CalendarDayState) => ({ value }));
  function drawDay({ day, refused, tabStop, preview, empty }: CalendarCell, holder: HTMLTableCellElement, days: Column['days']) {
    if (empty) return;
    mark(holder, 'aria-selected', String(day.selected)); mark(holder, 'data-range', day.range); mark(holder, 'data-preview', preview);
    let button = days.get(day.value); if (!button) { button = create('button', 'hw-calendar-day', holder); button.type = 'button'; days.set(day.value, button); }
    mark(button, 'data-date', day.value); mark(button, 'data-outside', day.outside); mark(button, 'data-content', Boolean(options.renderDay)); mark(button, 'aria-label', dayLabel(day.value, day) || nameOf(day.value));
    mark(button, 'aria-current', day.today && 'date'); mark(button, 'aria-disabled', refused && !day.disabled); mark(button, 'tabindex', tabStop ? 0 : -1); button.disabled = day.disabled;
    if (!options.renderDay) { rewrite(button, day.label, () => { button.textContent = day.label; }); return; }
    if (!button.firstChild) { create('span', 'hw-calendar-day-number', button); create('span', 'hw-calendar-day-content', button); }
    button.firstChild!.textContent = day.label; (button.lastChild as HTMLElement).replaceChildren(options.renderDay(day));
  }
  function drawMonth({ heading, table, days }: Column, { first, label, weeks }: CalendarView['months'][number], weekdays: CalendarView['weekdays']) {
    // A live region is written only when its text changes.
    rewrite(heading, label, () => { heading.textContent = label; });
    mark(table, 'aria-readonly', readonly()); mark(table, 'aria-busy', waits());
    const head = table.tHead!.rows[0]!, body = table.tBodies[0]!;
    rewrite(head, weekdays, () => head.replaceChildren(...weekdays.map(({ text: visible, compact, texts, name }) => {
      const cell = create('th'); cell.scope = 'col';
      if (visible === name && !compact) { cell.textContent = name; return cell; }
      const seen = create('span', 'hw-calendar-weekday', cell); seen.setAttribute('aria-hidden', 'true'); create('span', 'hw-sr-only', cell).textContent = name;
      if (!compact) { seen.textContent = visible; return cell; }
      const long = create('span', '', seen); long.textContent = visible; long.dataset.names = texts; create('span', 'hw-calendar-weekday-compact', seen).textContent = compact; return cell;
    })));
    // The same days keep their buttons, and with them the focus.
    rewrite(body, [calendar, first], () => { days.clear(); body.replaceChildren(...weeks.map(week => { const row = create('tr'); for (const _ of week) create('td', '', row).setAttribute('role', 'gridcell'); return row; })); });
    weeks.forEach((week, row) => week.forEach((cell, index) => drawDay(cell, body.rows[row]!.cells[index]!, days)));
  }
  /** The month and the year as selects, when the application named one of them. Texts that `enhance` holds for other components never add them. */
  function drawSelects({ columns: [column], selects: { month: months, year: years } }: ReturnType<typeof build>, { min, max }: Rules) {
    const heading = column!.heading, given = [ownText(root, 'monthLabel', options.monthLabel), ownText(root, 'yearLabel', options.yearLabel)].some(hasText);
    const monthName = given ? need('monthLabel', 'yearLabel is given') : undefined, yearName = given ? need('yearLabel', 'monthLabel is given') : undefined;
    if (monthName === undefined || yearName === undefined) { months.remove(); years.remove(); heading.removeAttribute('class'); return; }
    heading.className = 'hw-sr-only';
    const choices = getCalendarMonthChoices({ month: first, locale: locale!, calendar, min, max });
    for (const [select, name, list] of [[months, monthName, choices.months], [years, yearName, choices.years.map(year => ({ ...year, disabled: false }))]] as const) {
      mark(select, 'aria-label', name); select.disabled = disabled();
      rewrite(select, list, () => {
        while (select.options.length > list.length) select.options[list.length]!.remove();
        list.forEach(({ value, label, disabled }, index) => { const option = select.options[index] ?? create('option', '', select); option.value = value; option.textContent = label; option.disabled = disabled; });
      });
      select.value = first;
    }
    if (heading.nextElementSibling !== months) heading.after(months, years);
  }
  function news(current: Rules): string | undefined {
    const rule = getRefusalRule(current), { pending } = part.range?.() ?? {};
    // Each required text is asked for while it can be needed, so that a missing one is reported before it is.
    const unsupported = calendar === 'islamic-umalqura' ? need('unsupportedMessage', "the calendar is 'islamic-umalqura'") : undefined;
    const unavailable = rule ? need('unavailableMessage', rule) : undefined, prompt = part.prompt?.();
    if (waits()) return need('loadingMessage', 'loading is true');
    const held = said && said.start === pending && (said.chosen ?? part.chosen()) === part.chosen() && getCalendarPage(said.month, first, { calendar }) === undefined ? said : undefined;
    if (held?.reason !== undefined) {
      const own = part.getUnavailableMessage?.(held.reason, pending);
      return hasText(own) ? own : unavailable && fillText(owner, 'unavailableMessage', unavailable, { date: nameOf(held.reason) });
    }
    const lost = (part.range?.().value ?? [part.anchor()]).some(date => isDateInRange(date) && !isCalendarDateSupported(date, calendar));
    return prompt ?? (held?.chosen !== undefined ? part.chosenMessage(nameOf) : undefined) ?? (lost ? unsupported : undefined);
  }
  function draw() {
    if (scope.destroyed || locale === undefined) return;
    const current = rules(), blocked = disabled();
    const { weekdays, months, hasPrevious, hasNext } = getCalendarView({ ...current, locale, month, value: part.anchor(), range: part.range?.(), reached: part.reached?.(), weekStartsOn, weekdayFormat: options.weekdayFormat ?? (root.dataset.hwWeekdayFormat as WeekdayFormat | undefined), months: count, displayed, focused, disabled: blocked, loading: waits() });
    const starts = !parts, hadFocus = Boolean(activeDay()); parts ??= build();
    first = months[0]!.first; mark(root, 'data-calendar', calendar); mark(root, 'data-months', count);
    parts.columns.forEach((column, index) => { const month = months[index]; if (!month) column.root.remove(); else { drawMonth(column, month, weekdays); if (!column.root.parentElement) parts!.months.append(column.root); } });
    for (const [button, name, allowed] of [[parts.previous, 'previousLabel', hasPrevious], [parts.next, 'nextLabel', hasNext]] as const) {
      // `disabled` would take the focus from the button that has just shown the last month.
      mark(button, 'aria-label', requireText(owner, name, say(name)) && say(name)); button.disabled = blocked; mark(button, 'aria-disabled', !blocked && !allowed);
    }
    drawSelects(parts, current);
    // The name of the region for keys is the name of the calendar and the month. Inside it there are only controls and live
    // regions, because a screen reader reads no other text there.
    mark(parts.months, 'aria-labelledby', [root.getAttribute('aria-labelledby') || (hasText(root.getAttribute('aria-label')) ? root.id : ''), parts.columns[0]!.heading.id].filter(Boolean).join(' '));
    if (calendar === 'islamic-umalqura') {
      const range = say('supportedRangeLabel'), group = parts.columns[0]!.heading.parentElement!;
      writeText(parts.infoButton, 'aria-label', owner, 'supportedRangeLabel', range, "the calendar is 'islamic-umalqura'"); parts.infoPanel.textContent = getSupportedRangeText(range); if (group.lastElementChild !== parts.info) group.append(parts.info);
    } else { parts.tooltip.close(); parts.info.remove(); }
    const message = news(current) ?? '', busy = waits(), node = parts.message;
    rewrite(node, [message, busy], () => { appendDateMessage(node, message); if (busy && message) { const spinner = create('span', 'hw-spinner'); spinner.dataset.size = 'sm'; spinner.setAttribute('aria-hidden', 'true'); node.prepend(spinner); } });
    const dates = part.submitted(current); for (const { field, index } of fields) { field.value = dates[index]!; field.disabled = blocked; }
    // The day with the focus went with its month: the tab stop takes the focus, so that the keyboard stays in the calendar.
    if (hadFocus && !activeDay()) focus();
    if (starts && count === 2) { const observer = observeDisplayedMonths(root, now => { if (now !== displayed) { displayed = now; draw(); } }); scope.add(() => observer.destroy()); }
  }

  /** Asks for another month, from the one asked for last: two presses in one task move two months. Returns the day it is asked by. */
  function ask(find: (from: string) => string | undefined): string | undefined {
    const from = shownDay(), next = from ? find(from) : undefined;
    return next === undefined || getCalendarPage(next, from, { calendar }) === undefined ? undefined : month = next;
  }
  const report = (asked: string | undefined) => { if (asked === undefined) return; emit<'Calendar' | 'RangeCalendar'>(root, { month: asked }); options.onMonthChange?.(asked); };
  function turn(find: (from: string) => string | undefined) { focused = ''; said = undefined; const asked = ask(find); draw(); report(asked); }
  function goTo(date: string) {
    const page = getCalendarPage(date, shownDay(), { calendar, displayed }), asked = page && ask(() => page);
    focused = date; if (asked) said = undefined;
    draw(); buttonOf(date)?.focus(); report(asked);
  }
  /** The tab stop is the day that has the focus. The month is remembered by the day, so that another calendar system shows the month of this day. */
  function reach(button: HTMLButtonElement) {
    const date = button.dataset.date!, column = parts!.columns.findIndex(({ days }) => days.has(date)), stale = said?.reason !== undefined && said.reason !== date;
    if (!button.hasAttribute('data-outside')) month = column ? moveCalendarDate(date, -column, 'month', calendar) : date;
    if (stale) said = undefined;
    if (stale || focused !== date) { focused = date; draw(); }
  }
  function press(date: string, refused: boolean) {
    const { pending: start } = part.range?.() ?? {}, next = refused ? false : part.choose(date, rules());
    if (next === false) { said = { reason: date, month: shownDay(), start }; draw(); return; }
    const asked = getCalendarPage(date, shownDay() || date, { calendar, displayed }) && ask(() => date);
    said = next.complete ? { chosen: part.chosen(), month: shownDay() } : undefined; focused = date;
    draw(); next.report?.(); report(asked); next.after?.();
  }
  /** Another calendar system shows the month of the day that has the focus, else of the value that is shown, else of the day the month was asked by. */
  function change(system: CalendarSystem) {
    const anchor = part.anchor();
    if (!activeDay() && anchor && shownDay() && getCalendarPage(anchor, shownDay(), { calendar }) === undefined) month = anchor;
    calendar = system;
  }
  // Other settings of `enhance`: the texts are written again, and what has focus keeps it.
  refresh = () => {
    const next = calendarLocale(root, options.locale, component, false);
    // Intl refuses a tag with a mistake here, before anything changes, and the calendar can still take another one.
    if (next !== undefined) Intl.getCanonicalLocales(next);
    locale = next ?? locale;
    const system = calendarSystem(root, options.calendar); if (!chosen && system !== calendar) change(system);
    if (parts && picker && unnamed) writeOptional(root, 'aria-label', say('label'));
    draw();
  };
  // The calendar of a DatePicker is no control of the surrounding form; the picker resets it. Each opening starts from the
  // selected day, else from today: the focus memory and the month of the last opening are dropped.
  if (picker) { pickerOpenings.set(root, () => { focused = ''; month = inLimits(part.anchor()); said = undefined; draw(); }); scope.add(() => pickerOpenings.delete(root)); } else {
    const resets = observeFormReset(root, () => {
      if (scope.destroyed) return;
      const before = shownDay(), tell = part.reset(rules()); month = firstMonth(); focused = ''; said = undefined; draw();
      const now = firstMonth() || first; tell(); if (now && (!before || getCalendarPage(now, before, { calendar }) !== undefined)) report(now);
    });
    scope.add(() => resets.destroy());
  }
  const Observer = document.defaultView?.MutationObserver;
  if (Observer) { const observer = new Observer(() => draw()); observer.observe(root, { attributes: true, attributeFilter: ['data-hw-disabled', 'aria-disabled', 'data-hw-readonly', 'aria-readonly', 'data-hw-min', 'data-hw-max', ...dayAttributes] }); scope.add(() => observer.disconnect()); }
  return {
    draw,
    /** The value came from the application: it is the new tab stop, and the months show it. */
    adopt() {
      const day = part.anchor(); focused = ''; said = undefined;
      if (inLimits(day) && (displayed === 1 || !shownDay() || getCalendarPage(day, shownDay(), { calendar, displayed }) !== undefined)) month = day;
      draw();
    },
    /** Tells the form that the reader changed the value. */
    changed() { for (const { field } of fields) if (field.isConnected) nativeChange(field); },
    controller: {
      get calendar() { return calendar; }, get month() { return shownDay(); },
      setMonth(date: string) { if (scope.destroyed || !isDateInRange(date)) return; said = undefined; const asked = ask(() => date); month = date; draw(); report(asked); },
      setCalendar(system: CalendarSystem) { if (scope.destroyed) return; chosen = true; if (calendar === system) return; change(system); draw(); emit<'Calendar' | 'RangeCalendar'>(root, { calendar }); options.onCalendarChange?.(calendar); },
      setLoading(next: boolean) { loading = next; draw(); }, focus, destroy: () => scope.destroy(),
    } satisfies CalendarViewController,
    /** Chooses a day as the reader does. */
    select(date: string) { if (!scope.destroyed && !disabled() && !readonly() && !waits() && date && getDateViolation(date, rules()) === '') press(date, false); },
  };
}

export function createCalendar(root: HTMLElement, options: CalendarOptions = {}): CalendarController {
  const scope = createCleanup(), initial = options.value ?? root.dataset.hwValue ?? '';
  const allowed = (date: string) => isDateInRange(date, options.min ?? root.dataset.hwMin, options.max ?? root.dataset.hwMax) ? date : '';
  let value = allowed(initial);
  const report = () => { emit<'Calendar'>(root, { value }); options.onValueChange?.(value); };
  const { draw, adopt, changed, select, controller } = drawCalendar(scope, root, options, 'Calendar', {
    isDateDisabled: options.isDateDisabled, getUnavailableMessage: options.getUnavailableMessage,
    chosen: () => value, anchor: () => value,
    choose(date) {
      const before = value; value = date;
      return { complete: true, report() { if (before !== date) { report(); changed(); } }, after() { emit<'Calendar'>(root, { select: date }); options.onSelect?.(date); } };
    },
    chosenMessage(name) { const message = ownText(root, 'getSelectedMessage', options.getSelectedMessage); return typeof message === 'function' ? message(value) || undefined : message && fillText('Calendar', 'getSelectedMessage', message, { date: name(value) }); },
    names: [options.name ?? root.dataset.hwName ?? ''],
    // A form never submits a date that the calendar would not let the reader choose.
    submitted: rules => [getDateViolation(value, rules) === '' ? value : ''],
    reset() { const before = value; value = allowed(initial); return () => { if (value !== before) report(); }; },
  });
  draw();
  return {
    get value() { return value; }, get calendar() { return controller.calendar; }, get month() { return controller.month; }, select,
    setValue(date) { if (scope.destroyed || (date && !isDateInRange(date))) return; value = date; adopt(); },
    setMonth: controller.setMonth, setCalendar: controller.setCalendar, setLoading: controller.setLoading, focus: controller.focus, destroy: controller.destroy,
  };
}
