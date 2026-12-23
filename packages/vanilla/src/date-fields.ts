import { observeFieldValue, observeFormReset, parseDateFields } from '@hawiyah/core';
import type { CalendarSystem, DateFieldPart, DateFieldParts, DateFieldsViolation } from '@hawiyah/core';
import { bindGroupLabel, createCleanup, DATE_FIELD_PARTS, getDateFieldAutocomplete, getDateFieldsState, hasText, normalizeDateFieldText, observeFailedSubmission, observeFieldFocus, rewriteInputText, setOwnValidity, splitDateMessage } from '@hawiyah/core/internal';
import type { DateFieldsDraft } from '@hawiyah/core/internal';
import { calendarSystem, emit, ensureId, focusOn, named, nameRoot, remember, rememberValidity, required as find, requireText, text, validityMessage, writeText } from './dom.js';
import { bindSettings } from './provider.js';
import { createFieldMessage } from './field-message.js';
import type { FocusableController } from './value-controller.js';

/** Each text is also read from `data-hw-<kebab-name>` on the root. */
export interface DateFieldsOptions {
  /** The default date, Gregorian ISO in either calendar: the option, else data-hw-value, else the authored texts of the inputs. */
  value?: string;
  /** data-hw-calendar. Default 'gregory'. */
  calendar?: CalendarSystem;
  /** Inclusive bounds, Gregorian ISO dates (data-hw-min, data-hw-max). A date outside them is reported with invalidMessage. */
  min?: string; max?: string;
  /** Submits the ISO date in a hidden input (data-hw-name). */
  name?: string;
  /** data-hw-required="true", or `required` on an authored input. */
  required?: boolean;
  /** "bday" becomes the token of each input, in the Gregorian calendar only (data-hw-autocomplete). */
  autocomplete?: string;
  /** Names of the group and of its inputs where the markup has none. */
  label?: string; dayLabel?: string; monthLabel?: string; yearLabel?: string;
  /** Required with `required`. */
  requiredMessage?: string;
  incompleteMessage?: string; invalidMessage?: string;
  /** For a date outside the Umm al-Qura table. Required with that calendar. */
  unsupportedMessage?: string;
  onValueChange?: (value: string) => void;
}
export interface DateFieldsController extends FocusableController {
  /** The submitted value: the ISO date, '' while the inputs are empty or hold no valid date. */
  readonly value: string; readonly calendar: CalendarSystem;
  /** Neither method reports the value it was given. */
  setValue(value: string): void; setCalendar(calendar: CalendarSystem): void; destroy(): void;
}

/** A known date typed as day, month and year, over a fieldset with three inputs marked data-hw-part. */
export function createDateFields(root: HTMLElement, options: DateFieldsOptions = {}): DateFieldsController {
  const inputs = { day: find<HTMLInputElement>(root, '[data-hw-part="day"]'), month: find<HTMLInputElement>(root, '[data-hw-part="month"]'), year: find<HTMLInputElement>(root, '[data-hw-part="year"]') };
  const scope = createCleanup(); const all = DATE_FIELD_PARTS.map(part => inputs[part]);
  const say = (name: 'label' | 'dayLabel' | 'monthLabel' | 'yearLabel' | 'requiredMessage' | 'incompleteMessage' | 'invalidMessage' | 'unsupportedMessage') => text(root, name, options[name]);
  const texts = (): DateFieldParts => ({ day: inputs.day.value, month: inputs.month.value, year: inputs.year.value });
  const needed = options.required ?? (root.dataset.hwRequired === 'true' || all.some(input => input.required));
  const autocomplete = options.autocomplete ?? root.dataset.hwAutocomplete;
  // The calendar of `enhance` counts until the application chooses one.
  let system = calendarSystem(root, options.calendar), chosen = false;
  const rewrite = bindSettings(scope, root, 'DateFields', () => { if (!chosen) system = calendarSystem(root, options.calendar); follow(); });
  const rules = () => ({ calendar: system, min: options.min ?? root.dataset.hwMin, max: options.max ?? root.dataset.hwMax, required: needed, readOnly: inputs.day.readOnly });

  const id = ensureId(scope, root, 'date-fields');
  remember(scope, root, ['aria-label']);
  if (!hasText(root.querySelector('legend')?.textContent)) nameRoot(root, 'DateFields', say('label'));
  const originalTexts = texts(), originalInvalid = new Map(all.map(input => [input, input.getAttribute('aria-invalid')]));
  for (const part of DATE_FIELD_PARTS) {
    const input = inputs[part];
    const presence = observeFieldValue(input); scope.add(() => presence.destroy());
    remember(scope, input, ['id', 'type', 'inputmode', 'maxlength', 'autocomplete', 'required', 'aria-required', 'aria-invalid', 'aria-label']);
    remember(scope, input, ['data-size', 'data-variant']);
    // The size and the variant are written once, on the group.
    for (const look of ['data-size', 'data-variant']) { const value = root.getAttribute(look); if (value && !input.hasAttribute(look)) input.setAttribute(look, value); }
    rememberValidity(scope, input); scope.add(() => { input.value = originalTexts[part]; });
    if (!input.id) input.id = `${id}-${part}`;
    input.type = 'text'; input.inputMode = 'numeric';
    // A maxlength would cut a pasted text before its spaces and direction marks are removed.
    input.removeAttribute('maxlength');
    // The three inputs are one required date: the browser would ask for each one in its own words.
    input.required = false; if (needed) input.setAttribute('aria-required', 'true');
    if (!named(input) && ![...input.labels ?? []].some(label => hasText(label.textContent))) rewrite(() => writeText(input, 'aria-label', 'DateFields', `${part}Label`, say(`${part}Label`)));
  }
  const name = options.name ?? root.dataset.hwName;
  const canonical = name ? root.ownerDocument.createElement('input') : undefined;
  if (canonical) {
    canonical.type = 'hidden'; canonical.name = name!;
    let row: Element = inputs.year; while (row.parentElement && row.parentElement !== root) row = row.parentElement;
    row.after(canonical); scope.add(() => canonical.remove());
  }
  const showMessage = createFieldMessage(scope, root, root, id, (target, message) => target.replaceChildren(...splitDateMessage(message).map(part => {
    if (!part.date) return root.ownerDocument.createTextNode(part.text);
    const date = root.ownerDocument.createElement('bdi'); date.dir = 'ltr'; date.textContent = part.text; return date;
  })));
  const when = "calendar is 'islamic-umalqura'";
  requireText('DateFields', 'incompleteMessage', say('incompleteMessage')); requireText('DateFields', 'invalidMessage', say('invalidMessage'));
  if (needed) requireText('DateFields', 'requiredMessage', say('requiredMessage'), 'required is set');

  // `held` is the value of the application or the last typed one; the draft holds the texts that gave it.
  const authored = parseDateFields(texts(), inputs.day.readOnly ? { calendar: system } : rules());
  const start = options.value ?? root.dataset.hwValue;
  const initial: { value: string; draft?: DateFieldsDraft } = start === undefined ? { value: authored.value, draft: { parts: texts(), value: authored.value, calendar: system } } : { value: start };
  let held = initial.value, draft = initial.draft, notified = initial.value;
  // Shown once focus left the group with it, or after a failed submission; an unshown value is reported at once.
  let committed: DateFieldsViolation = '', failed = false, composing = false;
  const read = () => getDateFieldsState(held, draft, rules());
  const message = (violation: DateFieldsViolation) => {
    if (violation === 'empty') return validityMessage('DateFields', 'requiredMessage', say('requiredMessage'), 'required is set');
    if (violation === 'unsupported') return validityMessage('DateFields', 'unsupportedMessage', say('unsupportedMessage'), when);
    return violation === '' ? '' : validityMessage('DateFields', `${violation}Message`, say(`${violation}Message`));
  };
  const render = () => {
    const state = read(), said = message(state.violation);
    if (system === 'islamic-umalqura') requireText('DateFields', 'unsupportedMessage', say('unsupportedMessage'), when);
    for (const part of DATE_FIELD_PARTS) {
      const input = inputs[part], token = getDateFieldAutocomplete(autocomplete, part, system);
      if (input.value !== state.parts[part]) input.value = state.parts[part];
      if (autocomplete !== undefined) { if (token) input.setAttribute('autocomplete', token); else input.removeAttribute('autocomplete'); }
      setOwnValidity(input, state.part === part ? said : '');
    }
    if (failed && all.every(input => input.validity.valid)) failed = false;
    const reported = state.violation !== '' && (failed || state.unshown || committed === state.violation);
    for (const part of DATE_FIELD_PARTS) {
      const authored = originalInvalid.get(inputs[part]);
      if (reported ? state.part === part : failed) inputs[part].setAttribute('aria-invalid', 'true');
      else if (authored) inputs[part].setAttribute('aria-invalid', authored); else inputs[part].removeAttribute('aria-invalid');
    }
    showMessage(reported ? said : undefined);
    if (canonical) {
      // The hidden input is in the same fieldsets as the day, so only the own state of the day is copied.
      canonical.value = state.value; canonical.disabled = inputs.day.disabled;
      const form = inputs.day.getAttribute('form'); if (form) canonical.setAttribute('form', form); else canonical.removeAttribute('form');
    }
  };
  const notify = () => { if (notified === held) return; notified = held; emit<'DateFields'>(root, { value: held }); options.onValueChange?.(held); };
  const write = (parts: DateFieldParts, value: string) => { held = value; draft = { parts, value, calendar: system }; };
  // Texts that were no date before can be one under new rules, and the other way round.
  const follow = () => { const state = read(); if (draft && state.parts === draft.parts && state.value !== held) write(draft.parts, state.value); render(); notify(); };
  const type = (part: DateFieldPart) => {
    const input = inputs[part];
    // A composed text is rewritten when its composition ends, so that the input method keeps its place.
    const typed = composing ? input.value : rewriteInputText(input, normalizeDateFieldText), parts = read().parts;
    if (typed === parts[part]) return;
    const changed = { ...parts, [part]: typed }, next = parseDateFields(changed, rules());
    write(changed, next.value);
    if (next.violation !== committed) committed = '';
    render(); notify();
  };
  for (const part of DATE_FIELD_PARTS) {
    const input = inputs[part];
    scope.listen(input, 'input', () => type(part)); scope.listen(input, 'change', () => type(part));
    scope.listen(input, 'compositionstart', () => { composing = true; }); scope.listen(input, 'compositionend', () => { composing = false; type(part); });
  }
  const focus = observeFieldFocus(root, { leave() {
    if (inputs.day.readOnly) return;
    const { violation } = read(); committed = violation === 'empty' ? '' : violation; render();
  } });
  const submission = observeFailedSubmission(root, next => { if (next !== failed) { failed = next; render(); } });
  scope.add(() => submission.destroy());
  const label = bindGroupLabel(root, () => inputs.day.focus());
  scope.add(() => { focus.destroy(); label.destroy(); });
  const resets = observeFormReset(inputs.day, () => {
    if (scope.destroyed) return;
    held = initial.value; draft = initial.draft; committed = ''; follow();
  });
  scope.add(() => resets.destroy());
  const setCalendar = (next: CalendarSystem) => { if (scope.destroyed) return; chosen = true; if (next === system) return; system = next; follow(); };
  const Observer = root.ownerDocument.defaultView?.MutationObserver;
  if (Observer) {
    const observer = new Observer(records => {
      if (records.some(record => record.attributeName === 'data-hw-calendar')) { system = calendarSystem(root); chosen = root.hasAttribute('data-hw-calendar'); }
      follow();
    });
    observer.observe(root, { attributes: true, attributeFilter: ['disabled', 'data-hw-calendar', 'data-hw-min', 'data-hw-max'] });
    observer.observe(inputs.day, { attributes: true, attributeFilter: ['disabled', 'form', 'readonly'] });
    scope.add(() => observer.disconnect());
  }
  render();
  return {
    get value() { return read().value; }, get calendar() { return system; },
    setValue(value) { if (scope.destroyed) return; held = notified = value; draft = undefined; committed = ''; render(); },
    setCalendar, focus: focusOn(scope, () => inputs.day), destroy: () => scope.destroy(),
  };
}
