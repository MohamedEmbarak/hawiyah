import { formatCalendarDate, getCalendarMonth, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate, observeFormReset, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from '@hawiyah/core';
import type { CalendarMonth, CalendarSystem, HeadingLevel } from '@hawiyah/core';
import { createCleanup, hasText, isDisabled, normalizeHeadingLevel, undoOnError } from '@hawiyah/core/internal';
import { createTooltip } from './tooltip.js';
import { calendarSystem, emit, ensureId, eventElement, focusOn, named, nameRoot, nativeChange, readOnly, remember, requireText, templated, text, writeContent, writeOptional, writeText } from './dom.js';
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
  /** Status text when the value cannot be shown in the Umm al-Qura calendar. Required while the calendar is 'islamic-umalqura'. */
  unsupportedMessage?: string;
  rangeLabel?: string;
}
/** A BCP 47 `locale` (options.locale or data-hw-locale) is required: month and weekday names come from Intl. Without it the controller warns in development and renders nothing that Intl would produce. */
// Month and weekday names come from Intl, so a locale is required; the document language is never read and nothing falls back to a built-in or host locale.
export function calendarLocale(root: HTMLElement, locale: string | undefined, component: 'Calendar' | 'DatePicker', report = true): string | undefined {
  const value = text(root, 'locale', locale);
  if (report) requireText(component, 'locale', value);
  return value;
}
export interface CalendarOptions extends CalendarTexts {
  /** Optional accessible name of a day button; value is the ISO date (data-hw-day-label="… {value}"). Defaults to Intl formatting of the date. */
  getDayLabel?: string | ((value: string) => string);
  value?: string; month?: string; min?: string; max?: string; locale?: string; calendar?: CalendarSystem;
  weekStartsOn?: number; disabled?: boolean; readOnly?: boolean; name?: string;
  /** Level of the month heading, 1 to 6 (default 3; data-hw-heading-level). */
  headingLevel?: HeadingLevel;
  isDateDisabled?: (value: string) => boolean; onValueChange?: (value: string) => void;
  /** The reader moved to another month; month is an ISO date inside it. */
  onMonthChange?: (month: string) => void;
  /** A day was chosen, also when it is the current value. */
  onSelect?: (value: string) => void;
  onCalendarChange?: (calendar: CalendarSystem) => void;
}
export interface CalendarController extends FocusableController {
  readonly value: string; readonly calendar: CalendarSystem;
  select(value: string): void; setValue(value: string): void; setMonth(value: string): void; setCalendar(calendar: CalendarSystem): void; destroy(): void;
}

// Calendars nested in a DatePicker dialog: the dialog's calendarLabel already reports a missing name, so the calendar does not warn again.
export const pickerCalendars = new WeakSet<Element>();
// The picker asks its calendar to restart from the selected day at each opening; not part of the public controller.
export const pickerOpenings = new WeakMap<Element, () => void>();
// The picker writes its own texts before its calendar draws itself again; not part of the public controller.
export const pickerUpdates = new WeakMap<Element, () => void>();
export function createCalendar(root: HTMLElement, options: CalendarOptions = {}): CalendarController {
  const scope = createCleanup(); const document = root.ownerDocument;
  // A calendar in a DatePicker belongs to it: its texts are looked up and reported under that name.
  const picker = pickerCalendars.has(root), owner = picker ? 'DatePicker' : 'Calendar';
  let refresh = () => {};
  if (picker) { pickerUpdates.set(root, () => refresh()); scope.add(() => pickerUpdates.delete(root)); } else bindSettings(scope, root, owner, () => refresh());
  // The calendar of `enhance` counts until the reader or the application chooses one.
  let chosen = false;
  // The DatePicker reports its own missing locale, so its nested calendar does not warn again.
  const resolved = calendarLocale(root, options.locale, 'Calendar', !picker);
  if (resolved === undefined) {
    // No locale: no switch, toolbar, grid or status and no core call; the authored root is left untouched.
    let value = options.value ?? root.dataset.hwValue ?? ''; let calendar = calendarSystem(root, options.calendar);
    const setValue = (date: string) => { if (!scope.destroyed && (!date || isDateInRange(date))) value = date; };
    const select = (date: string) => { if (scope.destroyed || !isDateInRange(date, options.min ?? root.dataset.hwMin, options.max ?? root.dataset.hwMax) || options.isDateDisabled?.(date)) return; const changed = value !== date; value = date; if (changed) { emit<'Calendar'>(root, { value }); options.onValueChange?.(value); } emit<'Calendar'>(root, { select: value }); options.onSelect?.(value); };
    const setCalendar = (system: CalendarSystem) => { if (scope.destroyed) return; chosen = true; if (calendar === system) return; calendar = system; emit<'Calendar'>(root, { calendar }); options.onCalendarChange?.(calendar); };
    // A locale that comes later, with another `enhance`, draws the calendar.
    let drawn: CalendarController | undefined;
    refresh = () => {
      if (!chosen) calendar = calendarSystem(root, options.calendar);
      const late = calendarLocale(root, options.locale, 'Calendar', false); if (late === undefined) return;
      // Intl refuses a tag with a mistake here, while this calendar can still wait for another one.
      Intl.getCanonicalLocales(late);
      scope.destroy();
      drawn = undoOnError(() => createCalendar(root, Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(options), value: { value }, ...(chosen ? { calendar: { value: calendar } } : {}) })));
    };
    return {
      get value() { return drawn ? drawn.value : value; }, get calendar() { return drawn ? drawn.calendar : calendar; },
      select: date => (drawn?.select ?? select)(date), setValue: date => (drawn?.setValue ?? setValue)(date), setMonth: date => drawn?.setMonth(date), setCalendar: system => (drawn?.setCalendar ?? setCalendar)(system),
      focus: options => drawn?.focus(options),
      destroy() { scope.destroy(); drawn?.destroy(); },
    };
  }
  let locale: string = resolved;
  const say = (name: keyof CalendarTexts) => text(root, name, options[name]);
  const unnamed = !named(root); remember(scope, root, ['aria-label']); if (!picker || say('label') !== undefined) nameRoot(root, 'Calendar', say('label'));
  let calendar = calendarSystem(root, options.calendar);
  let min = options.min ?? root.dataset.hwMin; let max = options.max ?? root.dataset.hwMax;
  const refreshBounds = () => { min = options.min ?? root.dataset.hwMin; max = options.max ?? root.dataset.hwMax; };
  const weekStartsOn = options.weekStartsOn ?? Number(root.dataset.hwWeekStartsOn || 0);
  const initial = options.value ?? root.dataset.hwValue ?? '';
  let value = isDateInRange(initial, min, max) ? initial : '';
  const firstMonth = () => options.month ?? root.dataset.hwMonth ?? (value || undefined);
  let month = firstMonth();
  let focused = value;
  const disabled = () => !!options.disabled || root.dataset.hwDisabled === 'true' || root.getAttribute('aria-disabled') === 'true';
  const readonly = () => !!options.readOnly || readOnly(root);
  const selectable = (date: string) => { refreshBounds(); return isDateInRange(date, min, max) && isCalendarDateSupported(date, calendar) && !options.isDateDisabled?.(date); };
  const host = document.createElement('div'); host.className = 'hw-calendar-content'; root.append(host); scope.add(() => host.remove());
  const hidden = document.createElement('input'); hidden.type = 'hidden'; hidden.name = options.name ?? root.dataset.hwName ?? ''; if (hidden.name) { root.append(hidden); scope.add(() => hidden.remove()); }
  const titleId = ensureId(scope, host, 'calendar') + '-title';
  // One status for a value the Umm al-Qura calendar cannot show: present and empty from the first render, rewritten only when its text changes.
  const status = document.createElement('p'); status.className = 'hw-sr-only'; status.setAttribute('role', 'status'); host.after(status); scope.add(() => status.remove());
  let statusText = '';
  const info = document.createElement('div'); info.className = 'hw-calendar-info';
  const infoButton = document.createElement('span'); infoButton.tabIndex = 0; infoButton.className = 'hw-calendar-info-icon hw-tooltip-trigger'; infoButton.dataset.hwTooltipTrigger = ''; infoButton.setAttribute('role', 'img');
  const infoPanel = document.createElement('span'); infoPanel.className = 'hw-tooltip hw-calendar-range'; infoPanel.setAttribute('role', 'tooltip'); infoPanel.hidden = true;
  const infoLabel = document.createElement('span');
  const infoRange = document.createElement('bdi'); infoRange.dir = 'ltr'; infoRange.textContent = `${UMALQURA_MIN_DATE} – ${UMALQURA_MAX_DATE}`;
  const nameRange = () => {
    const range = say('rangeLabel'); writeContent(infoButton, owner, 'rangeLabel', range); writeOptional(infoButton, 'aria-label', range); writeOptional(infoPanel, 'aria-label', range);
    infoLabel.textContent = range ?? ''; infoPanel.replaceChildren(...range ? [infoLabel, ' ', infoRange] : [infoRange]);
  };
  nameRange(); info.append(infoButton, infoPanel);
  const infoTooltip = createTooltip(info); scope.add(() => infoTooltip.destroy());
  scope.listen(info, 'keydown', event => { if ((event as KeyboardEvent).key === 'Escape' && !infoPanel.hidden) { event.preventDefault(); event.stopPropagation(); infoTooltip.close(); } });
  let model: CalendarMonth;
  const button = (name: 'previousLabel' | 'nextLabel', action: string) => { const node = document.createElement('button'); node.type = 'button'; node.className = `hw-button hw-calendar-${action === 'previous' ? 'prev' : 'next'}`; const label = say(name); writeText(node, 'aria-label', owner, name, label); node.dataset.variant = 'ghost'; node.dataset.size = 'md'; node.dataset.hwCalendarAction = action; node.textContent = hasText(label) ? label! : ''; return node; };
  const dayLabel = templated(root, 'getDayLabel', options.getDayLabel, value => ({ value }));
  const render = (focusDate?: string, focusAction?: string) => {
    refreshBounds();
    model = getCalendarMonth({ month, value, min, max, locale, calendar, weekStartsOn, fixedWeeks: true });
    const first = model.days.find(day => !day.outside)!;
    month = first.value;
    const active = model.days.find(day => day.value === (focusDate || focused) && !day.disabled && selectable(day.value))
      ?? model.days.find(day => day.selected && !day.disabled && selectable(day.value))
      ?? model.days.find(day => day.today && !day.disabled && selectable(day.value))
      ?? model.days.find(day => !day.outside && !day.disabled && selectable(day.value))
      ?? model.days.find(day => !day.disabled && selectable(day.value));
    focused = active?.value || '';
    host.replaceChildren();
    const header = document.createElement('div'); header.className = 'hw-calendar-header';
    const previous = button('previousLabel', 'previous');
    const next = button('nextLabel', 'next');
    const heading = document.createElement(`h${normalizeHeadingLevel(options.headingLevel ?? root.dataset.hwHeadingLevel, 3)}`); heading.id = titleId; heading.textContent = model.label; heading.setAttribute('aria-live', 'polite');
    previous.disabled = disabled() || !model.hasPrevious;
    next.disabled = disabled() || !model.hasNext;
    const headingGroup = document.createElement('div'); headingGroup.className = 'hw-calendar-heading'; headingGroup.append(heading, info); header.append(previous, headingGroup, next); host.append(header);
    const grid = document.createElement('table'); grid.className = 'hw-calendar-grid'; grid.setAttribute('role', 'grid'); grid.setAttribute('aria-labelledby', titleId); grid.setAttribute('aria-readonly', String(readonly()));
    const head = document.createElement('thead'); const headings = document.createElement('tr');
    model.weekdays.forEach(label => { const cell = document.createElement('th'); cell.scope = 'col'; cell.className = 'hw-calendar-weekday'; cell.textContent = label; headings.append(cell); }); head.append(headings); grid.append(head);
    const body = document.createElement('tbody');
    for (let offset = 0; offset < 42; offset += 7) {
      const row = document.createElement('tr');
      for (const day of model.days.slice(offset, offset + 7)) {
        const cell = document.createElement('td'); cell.setAttribute('role', 'gridcell'); cell.setAttribute('aria-selected', String(day.selected));
        if (day.label) {
          const dateButton = document.createElement('button'); dateButton.type = 'button'; dateButton.className = 'hw-calendar-day'; dateButton.dataset.hwDate = day.value; dateButton.textContent = day.label;
          writeOptional(dateButton, 'aria-label', dayLabel(day.value) ?? formatCalendarDate(day.value, { locale, calendar, dateStyle: 'full' }));
          dateButton.toggleAttribute('data-selected', day.selected); if (day.today) dateButton.setAttribute('aria-current', 'date');
          dateButton.toggleAttribute('data-outside', day.outside); dateButton.toggleAttribute('data-today', day.today);
          dateButton.disabled = disabled() || day.disabled || !selectable(day.value); dateButton.tabIndex = day.value === focused && !dateButton.disabled ? 0 : -1; cell.append(dateButton);
        }
        row.append(cell);
      }
      body.append(row);
    }
    grid.append(body); host.append(grid);
    info.hidden = calendar !== 'islamic-umalqura'; infoTooltip.close();
    let wanted = '';
    if (calendar === 'islamic-umalqura') {
      const unsupported = say('unsupportedMessage');
      // A DatePicker reports its own missing unsupportedMessage.
      const present = picker ? hasText(unsupported) : requireText('Calendar', 'unsupportedMessage', unsupported, "the calendar is 'islamic-umalqura'");
      if (present && value && !isCalendarDateSupported(value, calendar)) wanted = unsupported!;
    }
    if (wanted !== statusText) { statusText = wanted; appendDateMessage(status, wanted); }
    // A form never submits a date that the calendar would not let the reader choose.
    hidden.value = value && selectable(value) ? value : ''; hidden.disabled = disabled();
    if (focusAction) host.querySelector<HTMLElement>(`[data-hw-calendar-action="${focusAction}"]`)?.focus();
    else if (focusDate) [...host.querySelectorAll<HTMLElement>('[data-hw-date]')].find(node => node.dataset.hwDate === focused)?.focus();
  };
  // The month is reported when the reader reaches another one, not when it follows a value.
  const reportMonth = (previous: string | undefined, date: string) => { if (month !== previous) { emit<'Calendar'>(root, { month: date }); options.onMonthChange?.(date); } };
  const visit = (date: string, focusDate?: string, focusAction?: string) => { const previous = month; month = date; render(focusDate, focusAction); reportMonth(previous, date); };
  const select = (date: string) => {
    if (scope.destroyed || disabled() || readonly() || !selectable(date)) return;
    const changed = value !== date; const previous = month; value = date; focused = date; month = date; render(date);
    if (changed) { emit<'Calendar'>(root, { value }); options.onValueChange?.(value); if (hidden.name) nativeChange(hidden); }
    reportMonth(previous, date);
    emit<'Calendar'>(root, { select: value }); options.onSelect?.(value);
  };
  const setMonth = (date: string) => { if (scope.destroyed || !isDateInRange(date)) return; visit(date); };
  // A new value is the new tab stop; the month follows only a value inside min and max.
  const setValue = (date: string) => { if (scope.destroyed || date && !isDateInRange(date)) return; refreshBounds(); value = date; focused = date; if (date && isDateInRange(date, min, max)) month = date; render(); };
  // Each opening of a picker starts from the selected day, else from today: the focus memory and the month of the last opening are dropped.
  if (picker) { pickerOpenings.set(root, () => { if (scope.destroyed) return; refreshBounds(); focused = value; month = value && isDateInRange(value, min, max) ? value : undefined; render(); }); scope.add(() => pickerOpenings.delete(root)); }
  const setCalendar = (system: CalendarSystem) => { if (scope.destroyed) return; chosen = true; if (calendar === system) return; calendar = system; refreshBounds(); month = value && isDateInRange(value, min, max) ? value : month; render(); emit<'Calendar'>(root, { calendar }); options.onCalendarChange?.(calendar); };
  // Other settings of `enhance`: the days are drawn again, and what has focus keeps it.
  refresh = () => {
    locale = calendarLocale(root, options.locale, 'Calendar', false) ?? locale;
    if (picker && unnamed) writeOptional(root, 'aria-label', say('label'));
    nameRange();
    const active = document.activeElement as HTMLElement | null, within = host.contains(active) ? active!.dataset : undefined;
    // Another calendar shows the month of the day that has the focus, else of the value that is shown, else of the first day shown.
    const system = calendarSystem(root, options.calendar);
    if (!chosen && system !== calendar) { calendar = system; month = within?.hwDate ?? (model.days.some(day => day.value === value && !day.outside) ? value : month); }
    render(within?.hwDate, within?.hwCalendarAction); if (within && active === infoButton) infoButton.focus();
  };
  scope.listen(host, 'click', event => {
    const target = eventElement(event)?.closest<HTMLElement>('button'); if (!target || isDisabled(target)) return;
    if (target.dataset.hwDate) select(target.dataset.hwDate);
    else if (target.dataset.hwCalendarAction) { const action = target.dataset.hwCalendarAction; focused = ''; visit(action === 'previous' ? model.previous : model.next, undefined, action); }
  });
  scope.listen(host, 'keydown', event => {
    const key = event as KeyboardEvent; const target = eventElement(event)?.closest<HTMLElement>('[data-hw-date]');
    if (!target || disabled() || key.ctrlKey || key.altKey || key.metaKey || key.isComposing) return;
    const current = target.dataset.hwDate!; let amount = 0; let unit: 'day' | 'month' | 'year' = 'day';
    if (key.key === 'ArrowLeft' || key.key === 'ArrowRight') amount = (key.key === 'ArrowRight' ? 1 : -1) * (getDirection(root) === 'rtl' ? -1 : 1);
    else if (key.key === 'ArrowUp' || key.key === 'ArrowDown') amount = key.key === 'ArrowDown' ? 7 : -7;
    else if (key.key === 'Home' || key.key === 'End') { const index = model.days.findIndex(day => day.value === current) % 7; amount = key.key === 'Home' ? -index : 6 - index; }
    else if (key.key === 'PageUp' || key.key === 'PageDown') { amount = key.key === 'PageDown' ? 1 : -1; unit = key.shiftKey ? 'year' : 'month'; }
    else return;
    key.preventDefault();
    try {
      let candidate = moveCalendarDate(current, amount, unit, calendar);
      for (let count = 0; count < 366 && !selectable(candidate); count++) {
        const weekEdge = key.key === 'Home' || key.key === 'End';
        if (weekEdge && count >= 6 || !weekEdge && ((min && candidate < min) || (max && candidate > max))) return;
        candidate = moveCalendarDate(candidate, key.key === 'Home' ? 1 : key.key === 'End' ? -1 : amount < 0 ? -1 : 1, 'day', calendar);
      }
      if (!selectable(candidate)) return; focused = candidate; visit(candidate, candidate);
    } catch (error) { if (!(error instanceof RangeError)) throw error; }
  });
  // The calendar of a DatePicker is no control of the surrounding form; the picker resets it.
  if (!picker) {
    const resets = observeFormReset(hidden.name ? hidden : root, () => {
      if (scope.destroyed) return; refreshBounds();
      const target = isDateInRange(initial, min, max) ? initial : ''; const changed = value !== target; const previous = month;
      value = target; const first = firstMonth(); month = first; focused = value; render();
      if (changed) { emit<'Calendar'>(root, { value }); options.onValueChange?.(value); }
      reportMonth(previous, first ?? month!);
    });
    scope.add(() => resets.destroy());
  }
  const Observer = document.defaultView?.MutationObserver; if (Observer) { const observer = new Observer(() => { if (!scope.destroyed) render(); }); observer.observe(root, { attributes: true, attributeFilter: ['data-hw-disabled', 'aria-disabled', 'data-hw-readonly', 'aria-readonly'] }); scope.add(() => observer.disconnect()); }
  render(); return { get value() { return value; }, get calendar() { return calendar; }, select, setValue, setMonth, setCalendar, focus: focusOn(scope, () => host.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]')), destroy: () => scope.destroy() };
}
