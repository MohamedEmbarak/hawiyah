import { formatCalendarDate, getCalendarMonth, getDateViolation, getDirection, isCalendarDateSupported, isDateInRange, moveCalendarDate, observeFieldValue, observeFormReset, UMALQURA_MAX_DATE, UMALQURA_MIN_DATE } from '@hawiyah/core';
import type { CalendarMonth, CalendarSystem, HeadingLevel } from '@hawiyah/core';
import { createCleanup, hasText, isDisabled, normalizeHeadingLevel, observeFailedSubmission, requireText, setOwnValidity } from '@hawiyah/core/internal';
import { createTooltip } from './tooltip.js';
import { createDialog } from './dialog.js';
import { emit, ensureId, eventElement, named, nameRoot, nativeChange, readOnly, remember, rememberValidity, required, text, validityMessage, writeContent, writeOptional, writeText } from './dom.js';

// Isolate displayed ISO dates from surrounding RTL prose without changing values.
function appendDateMessage(node: HTMLElement, message: string) {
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
function calendarLocale(root: HTMLElement, locale: string | undefined, component: 'Calendar' | 'DatePicker', report = true): string | undefined {
  const value = locale ?? root.dataset.hwLocale;
  if (hasText(value)) return value;
  if (report) requireText(component, 'locale', value);
  return undefined;
}
export interface CalendarOptions extends CalendarTexts {
  /** Optional accessible name of a day button; value is the ISO date. Defaults to Intl formatting of the date. */
  getDayLabel?: (value: string) => string;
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
export interface CalendarController {
  readonly value: string; readonly calendar: CalendarSystem;
  select(value: string): void; setValue(value: string): void; setMonth(value: string): void; setCalendar(calendar: CalendarSystem): void; destroy(): void;
}

// Calendars nested in a DatePicker dialog: the dialog's calendarLabel already reports a missing name, so the calendar does not warn again.
const pickerCalendars = new WeakSet<Element>();
// The picker asks its calendar to restart from the selected day at each opening; not part of the public controller.
const pickerOpenings = new WeakMap<Element, () => void>();
export function createCalendar(root: HTMLElement, options: CalendarOptions = {}): CalendarController {
  const scope = createCleanup(); const document = root.ownerDocument;
  // The DatePicker reports its own missing locale, so its nested calendar does not warn again.
  const resolved = calendarLocale(root, options.locale, 'Calendar', !pickerCalendars.has(root));
  if (resolved === undefined) {
    // No locale: no switch, toolbar, grid or status and no core call; the authored root is left untouched.
    let value = options.value ?? root.dataset.hwValue ?? ''; let calendar: CalendarSystem = options.calendar ?? (root.dataset.hwCalendar === 'islamic-umalqura' ? 'islamic-umalqura' : 'gregory');
    const setValue = (date: string) => { if (!scope.destroyed && (!date || isDateInRange(date))) value = date; };
    const select = (date: string) => { if (scope.destroyed || !isDateInRange(date, options.min ?? root.dataset.hwMin, options.max ?? root.dataset.hwMax) || options.isDateDisabled?.(date)) return; const changed = value !== date; value = date; if (changed) { emit(root, { value }); options.onValueChange?.(value); } emit(root, { select: value }); options.onSelect?.(value); };
    const setCalendar = (system: CalendarSystem) => { if (scope.destroyed || calendar === system) return; calendar = system; emit(root, { calendar }); options.onCalendarChange?.(calendar); };
    return { get value() { return value; }, get calendar() { return calendar; }, select, setValue, setMonth: () => {}, setCalendar, destroy: () => scope.destroy() };
  }
  const locale: string = resolved;
  const say = (name: keyof CalendarTexts) => text(root, name, options[name]);
  remember(scope, root, ['aria-label']); if (!pickerCalendars.has(root) || say('label') !== undefined) nameRoot(root, 'Calendar', say('label'));
  let calendar = options.calendar ?? (root.dataset.hwCalendar === 'islamic-umalqura' ? 'islamic-umalqura' : 'gregory');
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
  const infoButton = document.createElement('span'); infoButton.tabIndex = 0; infoButton.className = 'hw-calendar-info-icon hw-tooltip-trigger'; infoButton.dataset.hwTooltipTrigger = ''; infoButton.setAttribute('role', 'img'); const range = say('rangeLabel'); writeContent(infoButton, 'Calendar', 'rangeLabel', range);
  writeOptional(infoButton, 'aria-label', range); const infoPanel = document.createElement('span'); infoPanel.className = 'hw-tooltip hw-calendar-range'; infoPanel.setAttribute('role', 'tooltip'); infoPanel.hidden = true; writeOptional(infoPanel, 'aria-label', range);
  const infoLabel = document.createElement('span'); infoLabel.textContent = range ?? '';
  const infoRange = document.createElement('bdi'); infoRange.dir = 'ltr'; infoRange.textContent = `${UMALQURA_MIN_DATE} – ${UMALQURA_MAX_DATE}`;
  if (hasText(range)) infoPanel.append(infoLabel, ' ', infoRange); else infoPanel.append(infoRange); info.append(infoButton, infoPanel);
  const infoTooltip = createTooltip(info); scope.add(() => infoTooltip.destroy());
  scope.listen(info, 'keydown', event => { if ((event as KeyboardEvent).key === 'Escape' && !infoPanel.hidden) { event.preventDefault(); event.stopPropagation(); infoTooltip.close(); } });
  let model: CalendarMonth;
  const button = (name: 'previousLabel' | 'nextLabel', action: string) => { const node = document.createElement('button'); node.type = 'button'; node.className = `hw-button hw-calendar-${action === 'previous' ? 'prev' : 'next'}`; const label = say(name); writeText(node, 'aria-label', 'Calendar', name, label); node.dataset.variant = 'ghost'; node.dataset.hwCalendarAction = action; node.textContent = hasText(label) ? label! : ''; return node; };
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
          writeOptional(dateButton, 'aria-label', options.getDayLabel ? options.getDayLabel(day.value) : formatCalendarDate(day.value, { locale, calendar, dateStyle: 'full' }));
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
      const present = pickerCalendars.has(root) ? hasText(unsupported) : requireText('Calendar', 'unsupportedMessage', unsupported, "the calendar is 'islamic-umalqura'");
      if (present && value && !isCalendarDateSupported(value, calendar)) wanted = unsupported!;
    }
    if (wanted !== statusText) { statusText = wanted; appendDateMessage(status, wanted); }
    // A form never submits a date that the calendar would not let the reader choose.
    hidden.value = value && selectable(value) ? value : ''; hidden.disabled = disabled();
    if (focusAction) host.querySelector<HTMLElement>(`[data-hw-calendar-action="${focusAction}"]`)?.focus();
    else if (focusDate) [...host.querySelectorAll<HTMLElement>('[data-hw-date]')].find(node => node.dataset.hwDate === focused)?.focus();
  };
  // The month is reported when the reader reaches another one, not when it follows a value.
  const reportMonth = (previous: string | undefined, date: string) => { if (month !== previous) { emit(root, { month: date }); options.onMonthChange?.(date); } };
  const visit = (date: string, focusDate?: string, focusAction?: string) => { const previous = month; month = date; render(focusDate, focusAction); reportMonth(previous, date); };
  const select = (date: string) => {
    if (scope.destroyed || disabled() || readonly() || !selectable(date)) return;
    const changed = value !== date; const previous = month; value = date; focused = date; month = date; render(date);
    if (changed) { emit(root, { value }); options.onValueChange?.(value); if (hidden.name) nativeChange(hidden); }
    reportMonth(previous, date);
    emit(root, { select: value }); options.onSelect?.(value);
  };
  const setMonth = (date: string) => { if (scope.destroyed || !isDateInRange(date)) return; visit(date); };
  // A new value is the new tab stop; the month follows only a value inside min and max.
  const setValue = (date: string) => { if (scope.destroyed || date && !isDateInRange(date)) return; refreshBounds(); value = date; focused = date; if (date && isDateInRange(date, min, max)) month = date; render(); };
  // Each opening of a picker starts from the selected day, else from today: the focus memory and the month of the last opening are dropped.
  if (pickerCalendars.has(root)) { pickerOpenings.set(root, () => { if (scope.destroyed) return; refreshBounds(); focused = value; month = value && isDateInRange(value, min, max) ? value : undefined; render(); }); scope.add(() => pickerOpenings.delete(root)); }
  const setCalendar = (system: CalendarSystem) => { if (scope.destroyed || calendar === system) return; calendar = system; refreshBounds(); month = value && isDateInRange(value, min, max) ? value : month; render(); emit(root, { calendar }); options.onCalendarChange?.(calendar); };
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
  if (!pickerCalendars.has(root)) {
    const resets = observeFormReset(hidden.name ? hidden : root, () => {
      if (scope.destroyed) return; refreshBounds();
      const target = isDateInRange(initial, min, max) ? initial : ''; const changed = value !== target; const previous = month;
      value = target; const first = firstMonth(); month = first; focused = value; render();
      if (changed) { emit(root, { value }); options.onValueChange?.(value); }
      reportMonth(previous, first ?? month!);
    });
    scope.add(() => resets.destroy());
  }
  const Observer = document.defaultView?.MutationObserver; if (Observer) { const observer = new Observer(() => { if (!scope.destroyed) render(); }); observer.observe(root, { attributes: true, attributeFilter: ['data-hw-disabled', 'aria-disabled', 'data-hw-readonly', 'aria-readonly'] }); scope.add(() => observer.disconnect()); }
  render(); return { get value() { return value; }, get calendar() { return calendar; }, select, setValue, setMonth, setCalendar, destroy: () => scope.destroy() };
}

/** Text the date picker places on the elements it creates. Each is also read from `data-hw-<kebab-name>` on the root. */
export interface DatePickerTexts extends Omit<CalendarTexts, 'label'> {
  /** Accessible name of the Gregorian / Hijri switch that the picker renders in its dialog, and its two texts. Required while calendarSwitchable is true. */
  calendarSystemLabel?: string; gregorianLabel?: string; hijriLabel?: string;
  /** Dialog title and accessible name of the calendar, unless the dialog is named in markup. */
  calendarLabel?: string;
  /** Accessible name of the trigger, unless the trigger has its own aria-label or text. */
  openLabel?: string;
  /** Validation message for malformed or out-of-range typed input. */
  invalidMessage?: string;
  /** Validation message for a typed date that isDateDisabled rejects. Required when isDateDisabled is given. */
  unavailableMessage?: string;
}
/** A BCP 47 `locale` (options.locale or data-hw-locale) is required: dates are formatted with Intl. Without it the picker warns in development, keeps the typed ISO value, its validation and the trigger, shows no formatted date and leaves the dialog calendar empty. */
export interface DatePickerOptions extends DatePickerTexts { calendar?: CalendarSystem; /** False hides the calendar switch (data-hw-calendar-switchable="false"); true when omitted. */ calendarSwitchable?: boolean; locale?: string; getDayLabel?: (value: string) => string; onValueChange?: (value: string) => void; onCalendarChange?: (calendar: CalendarSystem) => void; isDateDisabled?: (value: string) => boolean; /** Level of the authored dialog title (default 2; data-hw-heading-level); the month heading is one level below it. */ headingLevel?: HeadingLevel }
export interface DatePickerController extends CalendarController { show(): void; close(): void }
export function createDatePicker(root: HTMLElement, options: DatePickerOptions = {}): DatePickerController {
  const locale = calendarLocale(root, options.locale, 'DatePicker');
  const say = (name: keyof DatePickerTexts) => text(root, name, options[name]);
  const input = required<HTMLInputElement>(root, '[data-hw-date-input]'); const trigger = required<HTMLButtonElement>(root, '[data-hw-date-trigger]');
  const dialog = required<HTMLDialogElement>(root, '[data-hw-date-dialog]'); const host = required<HTMLElement>(dialog, '[data-hw-date-calendar]');
  const scope = createCleanup(); const originalValue = input.value;
  const presence = observeFieldValue(input); scope.add(() => presence.destroy());
  let value = isDateInRange(input.value) ? input.value : ''; let lastNotifiedValue = value; let draft = input.value; let editing = false; let renderedValue = input.value;
  remember(scope, input, ['type', 'name', 'aria-describedby', 'aria-invalid', 'aria-haspopup', 'aria-expanded', 'aria-controls']);
  const originalInvalid = input.getAttribute('aria-invalid');
  const canonical = input.ownerDocument.createElement('input'); canonical.type = 'hidden'; canonical.name = input.name;
  const synchronizeSubmission = () => { canonical.value = value; canonical.disabled = input.disabled; const form = input.getAttribute('form'); if (form) canonical.setAttribute('form', form); else canonical.removeAttribute('form'); };
  input.type = 'text'; input.name = ''; root.append(canonical); scope.add(() => canonical.remove());
  const dialogId = ensureId(scope, dialog, 'date-picker');
  remember(scope, trigger, ['aria-haspopup', 'aria-controls', 'aria-expanded', 'disabled']); trigger.setAttribute('aria-haspopup', 'dialog'); trigger.setAttribute('aria-controls', dialogId);
  remember(scope, trigger, ['class', 'aria-label']);
  const originalTriggerContent = [...trigger.childNodes]; scope.add(() => trigger.replaceChildren(...originalTriggerContent));
  if (!hasText(trigger.getAttribute('aria-label'))) writeText(trigger, 'aria-label', 'DatePicker', 'openLabel', trigger.textContent?.trim() || say('openLabel'));
  trigger.classList.add('hw-date-picker-trigger');
  const icon = input.ownerDocument.createElement('span'); icon.className = 'hw-date-picker-icon'; icon.setAttribute('aria-hidden', 'true'); trigger.replaceChildren(icon);
  const control = input.parentElement;
  if (control && control === trigger.parentElement && control !== root) { remember(scope, control, ['class']); control.classList.add('hw-date-picker-control'); }
  input.setAttribute('aria-haspopup', 'dialog'); input.setAttribute('aria-controls', dialogId); input.removeAttribute('aria-expanded'); trigger.setAttribute('aria-expanded', 'false');
  rememberValidity(scope, input); scope.add(() => { input.value = originalValue; });
  const display = root.ownerDocument.createElement('output'); display.className = 'hw-sr-only hw-date-picker-value'; display.dataset.hwDateDisplay = ''; display.setAttribute('aria-live', 'polite'); display.setAttribute('aria-atomic', 'true'); if (input.id) display.setAttribute('for', input.id);
  root.append(display); scope.add(() => display.remove());
  const displayId = ensureId(scope, display, 'date-display');
  // aria-describedby: the application's ids, the formatted date while it shows one, the authored hint and error ids, the produced message.
  const authoredIds = [...new Set((input.getAttribute('aria-describedby') || '').split(/\s+/u).filter(Boolean))];
  const fieldPart = (id: string) => { const node = input.ownerDocument.getElementById(id); return !!node && root.contains(node) && node.matches('.hw-hint, .hw-error, [data-hw-error]'); };
  // The message the picker produces: written into an authored [data-hw-error], else into a p.hw-error it creates after the hint.
  const slot = root.querySelector<HTMLElement>('[data-hw-error]'); const slotContent = slot ? [...slot.childNodes] : []; const slotRole = slot?.getAttribute('role') ?? null;
  const applicationError = [...root.querySelectorAll<HTMLElement>('.hw-error')].find(node => node !== slot && hasText(node.textContent));
  let created: HTMLElement | undefined; let messageId = ''; let shownMessage = '';
  if (slot) { remember(scope, slot, ['role', 'id']); scope.add(() => slot.replaceChildren(...slotContent)); }
  scope.add(() => created?.remove());
  const showMessage = (message?: string) => {
    if (applicationError) return;
    if (message === undefined) {
      if (!messageId) return;
      if (slot) { slot.replaceChildren(...slotContent); if (slotRole === null) slot.removeAttribute('role'); else slot.setAttribute('role', slotRole); } else { created?.remove(); created = undefined; }
      messageId = ''; shownMessage = ''; return;
    }
    let target = slot ?? created;
    if (!target) {
      target = created = input.ownerDocument.createElement('p'); target.className = 'hw-error';
      const hint = root.querySelector('.hw-hint'); if (hint) hint.after(target); else root.append(target);
    }
    if (!target.id) target.id = input.id && !input.ownerDocument.getElementById(`${input.id}-error`) ? `${input.id}-error` : ensureId(scope, target, 'date-error');
    target.setAttribute('role', 'alert'); messageId = target.id;
    if (shownMessage !== message) { shownMessage = message; appendDateMessage(target, message); }
  };
  const describe = (formatted: boolean) => {
    const ids = [...authoredIds.filter(id => !fieldPart(id)), ...(formatted ? [displayId] : []), ...authoredIds.filter(fieldPart), ...(messageId ? [messageId] : [])];
    const next = [...new Set(ids)].join(' ');
    if (next) input.setAttribute('aria-describedby', next); else input.removeAttribute('aria-describedby');
  };
  // A failed submission marks the field until it is valid again or the form resets.
  let failed = false; const submission = observeFailedSubmission(input, next => { if (next !== failed) { failed = next; validate(); } }); scope.add(() => submission.destroy());
  remember(scope, dialog, ['aria-label']); remember(scope, host, ['aria-labelledby']);
  if (!named(dialog)) writeText(dialog, 'aria-label', 'DatePicker', 'calendarLabel', say('calendarLabel'));
  else if (!named(host) && dialog.hasAttribute('aria-labelledby')) host.setAttribute('aria-labelledby', dialog.getAttribute('aria-labelledby')!);
  requireText('DatePicker', 'invalidMessage', say('invalidMessage')); requireText('DatePicker', 'unsupportedMessage', say('unsupportedMessage'));
  if (options.isDateDisabled) requireText('DatePicker', 'unavailableMessage', say('unavailableMessage'), 'isDateDisabled is given');
  const modal = createDialog(dialog); scope.add(() => modal.destroy());
  const system = options.calendar ?? (root.dataset.hwCalendar === 'islamic-umalqura' ? 'islamic-umalqura' : 'gregory');
  const blocked = () => isDisabled(input) || input.readOnly;
  // The Gregorian / Hijri switch belongs to the picker: directly before the calendar root in the dialog body.
  const optionsRow = input.ownerDocument.createElement('div'); optionsRow.className = 'hw-calendar-options';
  const systemGroup = input.ownerDocument.createElement('div'); systemGroup.className = 'hw-calendar-system hw-calendar-switch'; systemGroup.setAttribute('role', 'radiogroup');
  const switchable = options.calendarSwitchable ?? root.dataset.hwCalendarSwitchable !== 'false';
  if (switchable) {
    writeText(systemGroup, 'aria-label', 'DatePicker', 'calendarSystemLabel', say('calendarSystemLabel'), 'calendarSwitchable is true');
    for (const [id, name] of [['gregory', 'gregorianLabel'], ['islamic-umalqura', 'hijriLabel']] as const) {
      const label = input.ownerDocument.createElement('label'); const radio = input.ownerDocument.createElement('input'); radio.type = 'radio'; radio.name = `${dialogId}-system`; radio.setAttribute('form', ''); radio.value = id; radio.dataset.hwCalendarSystem = ''; const caption = input.ownerDocument.createElement('span'); writeContent(caption, 'DatePicker', name, say(name), 'calendarSwitchable is true'); label.append(radio, caption); systemGroup.append(label);
    }
    optionsRow.append(systemGroup); host.before(optionsRow); scope.add(() => optionsRow.remove());
  }
  const syncSystem = () => { systemGroup.dataset.calendar = calendar.calendar; systemGroup.querySelectorAll<HTMLInputElement>('input').forEach(radio => { radio.checked = radio.value === calendar.calendar; radio.disabled = blocked(); }); };
  scope.listen(systemGroup, 'change', event => { const target = eventElement(event) as HTMLInputElement | null; if (target?.checked && !blocked()) calendar.setCalendar(target.value as CalendarSystem); });
  const validate = () => {
    const violation = getDateViolation(draft, { min: input.min || undefined, max: input.max || undefined, calendar: calendar.calendar, isDateDisabled: options.isDateDisabled });
    const supported = violation === '';
    const message = violation === 'unsupported' ? say('unsupportedMessage') : violation === 'unavailable' ? say('unavailableMessage') : violation === 'invalid' ? say('invalidMessage') : undefined;
    setOwnValidity(input, violation === '' ? '' : violation === 'unsupported' ? validityMessage('DatePicker', 'unsupportedMessage', message) : violation === 'unavailable' ? validityMessage('DatePicker', 'unavailableMessage', message, 'isDateDisabled is given') : validityMessage('DatePicker', 'invalidMessage', message));
    if (failed && input.validity.valid) failed = false;
    showMessage(violation !== '' && hasText(message) ? message : undefined);
    if (!supported || failed) input.setAttribute('aria-invalid', 'true'); else if (originalInvalid === null) input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', originalInvalid);
    trigger.disabled = blocked(); synchronizeSubmission(); syncSystem();
    const formatted = value && locale !== undefined && isCalendarDateSupported(value, calendar.calendar) ? formatCalendarDate(value, { locale, calendar: calendar.calendar, dateStyle: 'full' }) : '';
    display.hidden = !formatted; if (display.textContent !== formatted) display.textContent = formatted;
    describe(!!formatted);
    renderedValue = !editing && draft && supported && locale !== undefined ? formatCalendarDate(draft, { locale, calendar: calendar.calendar, dateStyle: 'medium' }) : draft;
    input.value = renderedValue;
    presence.refresh();
  };
  pickerCalendars.add(host); scope.add(() => pickerCalendars.delete(host));
  const calendar = createCalendar(host, {
    value, get min() { return input.min || undefined; }, get max() { return input.max || undefined; }, locale, calendar: system, isDateDisabled: options.isDateDisabled, getDayLabel: options.getDayLabel,
    get label() { return dialog.getAttribute('aria-label') ?? undefined; }, get previousLabel() { return say('previousLabel'); }, get nextLabel() { return say('nextLabel'); }, get unsupportedMessage() { return say('unsupportedMessage'); },
    get rangeLabel() { return say('rangeLabel'); }, headingLevel: normalizeHeadingLevel(options.headingLevel ?? root.dataset.hwHeadingLevel, 2, 1),
    onSelect(date) { if (blocked() || !isDateInRange(date, input.min || undefined, input.max || undefined)) return; input.value = date; nativeChange(input); modal.close(); },
    onCalendarChange(next) { validate(); emit(root, { calendar: next }); options.onCalendarChange?.(next); },
  });
  scope.add(() => calendar.destroy());
  scope.listen(host, 'hw:change', event => event.stopPropagation());
  const acceptDraft = () => {
    if (scope.destroyed) return;
    if (blocked()) { validate(); return; }
    if (input.value === renderedValue) return;
    draft = input.value;
    if (!draft || isDateInRange(draft)) { value = draft; calendar.setValue(value); }
    validate();
    if (lastNotifiedValue !== value) { lastNotifiedValue = value; emit(root, { value }); options.onValueChange?.(value); }
  };
  const show = (origin: HTMLElement = trigger) => { if (scope.destroyed || blocked()) return; pickerOpenings.get(host)?.(); modal.show(origin); trigger.setAttribute('aria-expanded', 'true'); host.querySelector<HTMLElement>('.hw-calendar-day[tabindex="0"]')?.focus(); };
  scope.listen(trigger, 'click', event => { event.preventDefault(); show(); });
  scope.listen(input, 'keydown', event => { const key = event as KeyboardEvent; if (!key.defaultPrevented && !key.isComposing && !key.ctrlKey && !key.metaKey && !key.shiftKey && key.key === 'ArrowDown' && !blocked()) { key.preventDefault(); show(input); } });
  scope.listen(dialog, 'click', event => { if (eventElement(event)?.closest('[data-hw-date-close]')) { event.preventDefault(); modal.close(); } });
  scope.listen(dialog, 'close', () => trigger.setAttribute('aria-expanded', 'false'));
  scope.listen(input, 'input', acceptDraft); scope.listen(input, 'change', acceptDraft);
  scope.listen(input, 'focus', () => { if (!blocked()) { editing = true; validate(); input.select(); } });
  scope.listen(input, 'blur', () => { editing = false; validate(); });
  const resets = observeFormReset(input, () => {
    if (scope.destroyed) return;
    draft = input.defaultValue; value = isDateInRange(draft) ? draft : ''; failed = false;
    calendar.setValue(value); validate(); modal.close();
    if (lastNotifiedValue !== value) { lastNotifiedValue = value; emit(root, { value }); options.onValueChange?.(value); }
  });
  scope.add(() => resets.destroy());
  const Observer = input.ownerDocument.defaultView?.MutationObserver;
  if (Observer) {
    const observer = new Observer(records => {
      const renames = records.filter(record => record.attributeName === 'name');
      const name = input.getAttribute('name');
      // Ignore our own nonempty-name -> empty-name mutation. Explicit caller
      // clears (oldValue is already empty) still remove the submission name.
      if (renames.length && (name !== '' || renames.some(record => record.oldValue === ''))) {
        canonical.name = name ?? ''; if (name !== '') input.name = '';
      }
      if (records.some(record => record.attributeName === 'min' || record.attributeName === 'max')) calendar.setValue(value);
      validate(); if (blocked()) modal.close();
    });
    observer.observe(input, { attributes: true, attributeOldValue: true, attributeFilter: ['disabled', 'readonly', 'min', 'max', 'form', 'name'] });
    scope.add(() => observer.disconnect());
  }
  validate();
  return { get value() { return value; }, get calendar() { return calendar.calendar; }, select: calendar.select, setValue(next) { if (!next || isDateInRange(next)) { value = next; draft = next; lastNotifiedValue = next; calendar.setValue(next); validate(); } }, setMonth: calendar.setMonth, setCalendar: calendar.setCalendar, show: () => show(), close: () => modal.close(), destroy: () => scope.destroy() };
}
