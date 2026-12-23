import { formatCalendarDate, getDateViolation, isCalendarDateSupported, isDateInRange, observeFieldValue, observeFormReset } from '@hawiyah/core';
import type { CalendarDayState, CalendarSystem, HeadingLevel, WeekdayFormat } from '@hawiyah/core';
import { createCleanup, fillText, getRefusalRule, hasText, isDisabled, normalizeHeadingLevel, observeFailedSubmission, setOwnValidity } from '@hawiyah/core/internal';
import { createDialog } from './dialog.js';
import { calendarSystem, emit, ensureId, eventElement, focusOn, named, nativeChange, ownText, remember, rememberValidity, required, requireText, text, validityMessage, writeContent, writeText } from './dom.js';
import { bindSettings } from './provider.js';
import type { CalendarTexts, CalendarController } from './calendar.js';
import { calendarLocale, appendDateMessage, dayAttributes, isLoading, pickerCalendars, createCalendar, pickerOpenings, pickerUpdates, refusalOf } from './calendar.js';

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
}
/** A BCP 47 `locale` (options.locale or data-hw-locale) is required: dates are formatted with Intl. Without it the picker warns in development, keeps the typed ISO value, its validation and the trigger, shows no formatted date and leaves the dialog calendar empty. */
export interface DatePickerOptions extends DatePickerTexts { calendar?: CalendarSystem; /** False hides the calendar switch (data-hw-calendar-switchable="false"); true when omitted. */ calendarSwitchable?: boolean; locale?: string; getDayLabel?: string | ((value: string, day: CalendarDayState) => string); onValueChange?: (value: string) => void; onCalendarChange?: (calendar: CalendarSystem) => void; isDateDisabled?: (value: string) => boolean; /** The reason for one date: the error of a typed one, and what the calendar says about a day. It is used instead of unavailableMessage when it returns a text. */ getUnavailableMessage?: (value: string) => string; /** As in the calendar: data-hw-disabled-dates and data-hw-disabled-weekdays. */ disabledDates?: readonly string[]; disabledWeekdays?: readonly number[]; /** data-hw-weekday-format */ weekdayFormat?: WeekdayFormat; /** One month in the dialog, or two side by side (default 1; data-hw-visible-months). */ visibleMonths?: 1 | 2; /** The application still looks up which days are free (data-hw-loading); loadingMessage says so. */ loading?: boolean; /** Content below the number of a day. It is not interactive and no part of the name of the day. */ renderDay?: (day: CalendarDayState) => Node | string; /** Level of the authored dialog title (default 2; data-hw-heading-level); the month heading is one level below it. */ headingLevel?: HeadingLevel }
export interface DatePickerController extends CalendarController { show(): void; close(): void }
export function createDatePicker(root: HTMLElement, options: DatePickerOptions = {}): DatePickerController {
  let locale = calendarLocale(root, options.locale, 'DatePicker');
  const say = (name: keyof DatePickerTexts) => text(root, name, options[name]);
  const input = required<HTMLInputElement>(root, '[data-hw-date-input]'); const trigger = required<HTMLButtonElement>(root, '[data-hw-date-trigger]');
  const dialog = required<HTMLDialogElement>(root, '[data-hw-date-dialog]'); const host = required<HTMLElement>(dialog, '[data-hw-date-calendar]');
  const scope = createCleanup(); const originalValue = input.value;
  // The texts outside the calendar and the validation are written once, and again when `enhance` brings others.
  const write = bindSettings(scope, root, 'DatePicker', () => { locale = calendarLocale(root, options.locale, 'DatePicker', false) ?? locale; pickerUpdates.get(host)?.(); validate(); });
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
  const triggerText = trigger.textContent?.trim();
  if (!hasText(trigger.getAttribute('aria-label'))) write(() => writeText(trigger, 'aria-label', 'DatePicker', 'openLabel', triggerText || say('openLabel')));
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
  if (!named(dialog)) write(() => writeText(dialog, 'aria-label', 'DatePicker', 'calendarLabel', say('calendarLabel')));
  else if (!named(host) && dialog.hasAttribute('aria-labelledby')) host.setAttribute('aria-labelledby', dialog.getAttribute('aria-labelledby')!);
  requireText('DatePicker', 'invalidMessage', say('invalidMessage')); requireText('DatePicker', 'unsupportedMessage', say('unsupportedMessage'));
  let loading: boolean | undefined;
  const refusal = () => ({ isDateDisabled: options.isDateDisabled, ...refusalOf(root, options) }), waits = () => loading ?? isLoading(root, options.loading);
  if (getRefusalRule(refusal())) requireText('DatePicker', 'unavailableMessage', say('unavailableMessage'), getRefusalRule(refusal()));
  const reasonFor = (date: string) => {
    const own = options.getUnavailableMessage?.(date), message = say('unavailableMessage'); if (hasText(own)) return own;
    return message && locale !== undefined ? fillText('DatePicker', 'unavailableMessage', message, { date: formatCalendarDate(date, { locale, calendar: calendar.calendar, dateStyle: 'full' }) }) : message;
  };
  const modal = createDialog(dialog); scope.add(() => modal.destroy());
  const blocked = () => isDisabled(input) || input.readOnly;
  // The Gregorian / Hijri switch belongs to the picker: directly before the calendar root in the dialog body.
  const optionsRow = input.ownerDocument.createElement('div'); optionsRow.className = 'hw-calendar-options';
  const systemGroup = input.ownerDocument.createElement('div'); systemGroup.className = 'hw-calendar-system hw-calendar-switch'; systemGroup.setAttribute('role', 'radiogroup');
  const switchable = options.calendarSwitchable ?? root.dataset.hwCalendarSwitchable !== 'false';
  if (switchable) {
    write(() => writeText(systemGroup, 'aria-label', 'DatePicker', 'calendarSystemLabel', say('calendarSystemLabel'), 'calendarSwitchable is true'));
    for (const [id, name] of [['gregory', 'gregorianLabel'], ['islamic-umalqura', 'hijriLabel']] as const) {
      const label = input.ownerDocument.createElement('label'); const radio = input.ownerDocument.createElement('input'); radio.type = 'radio'; radio.name = `${dialogId}-system`; radio.setAttribute('form', ''); radio.value = id; radio.dataset.hwCalendarSystem = ''; const caption = input.ownerDocument.createElement('span'); write(() => writeContent(caption, 'DatePicker', name, say(name), 'calendarSwitchable is true')); label.append(radio, caption); systemGroup.append(label);
    }
    optionsRow.append(systemGroup); host.before(optionsRow); scope.add(() => optionsRow.remove());
  }
  const syncSystem = () => { systemGroup.dataset.calendar = calendar.calendar; systemGroup.querySelectorAll<HTMLInputElement>('input').forEach(radio => { radio.checked = radio.value === calendar.calendar; radio.disabled = blocked(); }); };
  scope.listen(systemGroup, 'change', event => { const target = eventElement(event) as HTMLInputElement | null; if (target?.checked && !blocked()) calendar.setCalendar(target.value as CalendarSystem); });
  const validate = () => {
    // Whether a typed date is free is known when the application has looked it up.
    const violation = getDateViolation(draft, { min: input.min || undefined, max: input.max || undefined, calendar: calendar.calendar, ...(waits() ? {} : refusal()) });
    const supported = violation === '';
    const message = violation === 'unsupported' ? say('unsupportedMessage') : violation === 'unavailable' ? reasonFor(draft) : violation === 'invalid' ? say('invalidMessage') : undefined;
    setOwnValidity(input, violation === '' ? '' : violation === 'unsupported' ? validityMessage('DatePicker', 'unsupportedMessage', message) : violation === 'unavailable' ? validityMessage('DatePicker', 'unavailableMessage', message, getRefusalRule(refusal())) : validityMessage('DatePicker', 'invalidMessage', message));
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
  const visibleMonths = (options.visibleMonths ?? Number(root.dataset.hwVisibleMonths)) === 2 ? 2 : 1;
  // The style sheet makes the dialog wide enough for two months by it.
  if (visibleMonths === 2) { remember(scope, root, ['data-months']); root.dataset.months = '2'; }
  pickerCalendars.add(host); scope.add(() => pickerCalendars.delete(host));
  const calendar = createCalendar(host, {
    value, get min() { return input.min || undefined; }, get max() { return input.max || undefined; }, get locale() { return locale; }, get calendar() { return calendarSystem(root, options.calendar); }, isDateDisabled: options.isDateDisabled, getUnavailableMessage: options.getUnavailableMessage, getDayLabel: ownText(root, 'getDayLabel', options.getDayLabel), renderDay: options.renderDay,
    get disabledDates() { return refusal().disabledDates; }, get disabledWeekdays() { return refusal().disabledWeekdays; }, get loading() { return waits(); }, visibleMonths, weekdayFormat: options.weekdayFormat ?? (root.dataset.hwWeekdayFormat as WeekdayFormat | undefined),
    get monthLabel() { return ownText(root, 'monthLabel', options.monthLabel); }, get yearLabel() { return ownText(root, 'yearLabel', options.yearLabel); }, get unavailableMessage() { return say('unavailableMessage'); }, get loadingMessage() { return say('loadingMessage'); },
    get label() { return dialog.getAttribute('aria-label') ?? undefined; }, get previousLabel() { return say('previousLabel'); }, get nextLabel() { return say('nextLabel'); }, get unsupportedMessage() { return say('unsupportedMessage'); },
    get supportedRangeLabel() { return say('supportedRangeLabel'); }, headingLevel: normalizeHeadingLevel(options.headingLevel ?? root.dataset.hwHeadingLevel, 2, 1),
    onSelect(date) { if (blocked() || !isDateInRange(date, input.min || undefined, input.max || undefined)) return; input.value = date; nativeChange(input); modal.close(); },
    onCalendarChange(next) { validate(); emit<'DatePicker'>(root, { calendar: next }); options.onCalendarChange?.(next); },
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
    if (lastNotifiedValue !== value) { lastNotifiedValue = value; emit<'DatePicker'>(root, { value }); options.onValueChange?.(value); }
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
    draft = input.defaultValue; value = isDateInRange(draft) ? draft : '';
    calendar.setValue(value); validate(); modal.close();
    if (lastNotifiedValue !== value) { lastNotifiedValue = value; emit<'DatePicker'>(root, { value }); options.onValueChange?.(value); }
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
    const days = new Observer(() => { pickerUpdates.get(host)?.(); validate(); }); days.observe(root, { attributes: true, attributeFilter: dayAttributes }); scope.add(() => days.disconnect());
  }
  validate();
  return { get value() { return value; }, get calendar() { return calendar.calendar; }, select: calendar.select, setValue(next) { if (!next || isDateInRange(next)) { value = next; draft = next; lastNotifiedValue = next; calendar.setValue(next); validate(); } }, get month() { return calendar.month; }, setMonth: calendar.setMonth, setCalendar: calendar.setCalendar, setLoading(next) { loading = next; calendar.setLoading(next); validate(); }, focus: focusOn(scope, () => input), show: () => show(), close: () => modal.close(), destroy: () => scope.destroy() };
}
