'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { parseDateFields } from '@hawiyah/core';
import type { CalendarSystem, DateFieldPart, DateFieldsViolation } from '@hawiyah/core';
import { bindGroupLabel, DATE_FIELD_PARTS, getDateFieldAutocomplete, getDateFieldsState, hasText, normalizeDateFieldText, rewriteInputText, setOwnValidity, splitDateMessage } from '@hawiyah/core/internal';
import type { DateFieldsDraft } from '@hawiyah/core/internal';
import { useFieldFocus, useFormReset } from './expanded-shared.js';
import { assignRef, cx, descriptionIds, requiredMarker, text, useControllable, useFailedSubmission, useFieldControl, useFieldId, useFieldValueRef } from './shared.js';
import type { FieldDecoration, FieldName } from './shared.js';
import type { FieldAppearance } from './shared.js';

interface DateFieldsBaseProps extends Omit<ComponentPropsWithRef<'fieldset'>, 'defaultValue' | 'onChange'>, Omit<FieldDecoration, 'label'>, FieldAppearance {
  /** The Gregorian ISO date in either calendar, '' while the inputs are empty or hold no valid date. */
  value?: string; defaultValue?: string; onValueChange?: (value: string) => void;
  /** Hides the legend visually; it stays the accessible name of the group. */
  labelHidden?: boolean;
  /** Visible labels of the three inputs. */
  dayLabel: string; monthLabel: string; yearLabel: string;
  /** Inclusive bounds, Gregorian ISO dates. A date outside them is reported with `invalidMessage`. */
  min?: string; max?: string;
  /** Submits the ISO date in a hidden input; the three inputs have no name. */
  name?: string; form?: string; readOnly?: boolean;
  /** "bday" becomes the token of each input, in the Gregorian calendar only. */
  autoComplete?: string;
  incompleteMessage: string; invalidMessage: string;
}
/** The group is named by `label` (or aria-label / aria-labelledby). `requiredMessage` is required with `required`,
 * and `unsupportedMessage`, for a date outside the Umm al-Qura table, with that calendar. */
export type DateFieldsProps = DateFieldsBaseProps & FieldName
  & ({ required?: false; requiredMessage?: string } | { required?: boolean; requiredMessage: string })
  & ({ calendar?: 'gregory'; unsupportedMessage?: string } | { calendar?: CalendarSystem; unsupportedMessage: string });

function PartInput(props: ComponentPropsWithRef<'input'>) {
  const ref = useFieldValueRef(props.ref);
  // No maxlength: the browser would cut a pasted ' 15' before the space is removed.
  return <input {...props} ref={ref} className="hw-input" type="text" inputMode="numeric" />;
}

/** A known date, such as a birth date, typed as day, month and year. */
export function DateFields({ value, defaultValue = '', onValueChange, label, labelHidden = false, dayLabel, monthLabel, yearLabel, calendar = 'gregory', min, max, name, form, required, readOnly, autoComplete, requiredMessage, incompleteMessage, invalidMessage, unsupportedMessage, hint, error, ref, className, size = 'md', variant = 'outline', ...props }: DateFieldsProps) {
  const field = useFieldControl({ ...props, required }); const generated = `hw-date-fields-${useId()}`; const outer = useFieldId(); const id = props.id ?? outer ?? generated;
  // {id}-hint and {id}-error can be those of the surrounding Field.
  const decoration = outer === undefined ? id : generated;
  const needed = Boolean(field.required);
  const legend = hasText(label) ? label : hasText(props['aria-label']) || hasText(field['aria-labelledby']) ? undefined : text('DateFields', 'label', label);
  const labels = { day: text('DateFields', 'dayLabel', dayLabel), month: text('DateFields', 'monthLabel', monthLabel), year: text('DateFields', 'yearLabel', yearLabel) };
  const messages = {
    empty: needed ? text('DateFields', 'requiredMessage', requiredMessage, 'required is set') : undefined,
    incomplete: text('DateFields', 'incompleteMessage', incompleteMessage), invalid: text('DateFields', 'invalidMessage', invalidMessage),
    unsupported: calendar === 'islamic-umalqura' ? text('DateFields', 'unsupportedMessage', unsupportedMessage, "calendar is 'islamic-umalqura'") : undefined,
  };
  const group = useRef<HTMLFieldSetElement | null>(null); const inputs = useRef<Record<DateFieldPart, HTMLInputElement | null>>({ day: null, month: null, year: null }); const day = useRef<HTMLInputElement | null>(null);
  const composing = useRef(false);
  const [held, hold] = useControllable(value, defaultValue, onValueChange);
  const [draft, setDraft] = useState<DateFieldsDraft>();
  const options = { calendar, min, max, required: needed, readOnly };
  const state = getDateFieldsState(held, draft, options);
  // Shown once focus left the group with it, or after a failed submission; an unshown value is reported at once.
  const [committed, commit] = useState<DateFieldsViolation>(''); const failed = useFailedSubmission(group);
  const reported = state.violation !== '' && (failed || state.unshown || committed === state.violation);
  const message = state.violation === '' ? undefined : messages[state.violation];
  const shownError = error || (reported && message ? splitDateMessage(message).map((part, index) => part.date ? <bdi key={index} dir="ltr">{part.text}</bdi> : part.text) : undefined);
  // A script, or a handler of the application, can fill the next input before the first is rendered: until then these are the texts.
  const written = useRef<DateFieldsDraft['parts'] | undefined>(undefined); written.current = undefined;
  const write = (parts: DateFieldsDraft['parts'], next: string) => { written.current = parts; setDraft({ parts, value: next, calendar }); hold(next); };
  const type = (part: DateFieldPart, input: HTMLInputElement) => {
    // A composed text is rewritten when its composition ends, so that the input method keeps its place.
    const typed = composing.current ? input.value : rewriteInputText(input, normalizeDateFieldText);
    const shown = written.current ?? state.parts; if (typed === shown[part]) return;
    const parts = { ...shown, [part]: typed }; const next = parseDateFields(parts, options);
    write(parts, next.value);
    if (next.violation !== committed) commit('');
  };
  useFieldFocus(group, { leave: () => { if (!readOnly) commit(state.violation === 'empty' ? '' : state.violation); } });
  useEffect(() => { const label = bindGroupLabel(group.current!, () => day.current?.focus()); return () => label.destroy(); }, []);
  useFormReset(day, () => { setDraft(undefined); hold(defaultValue); commit(''); });
  // Another value of the application ends the draft, so that its texts do not return with a later value. The reader did not commit that value.
  useLayoutEffect(() => { if (draft?.value !== held) { setDraft(undefined); commit(''); } }, [held]);
  // Texts that were no date before can be one under new rules, and the other way round.
  useEffect(() => { if (draft && state.parts === draft.parts && state.value !== held) write(draft.parts, state.value); }, [calendar, min, max]);
  // A layout effect: useFailedSubmission reads the validity in an effect of the same render.
  useLayoutEffect(() => { for (const part of DATE_FIELD_PARTS) setOwnValidity(inputs.current[part], state.part === part ? message ?? ' ' : ''); }, [state.part, message]);
  return <fieldset {...props} ref={node => { group.current = node; assignRef(ref, node); }} id={id} className={cx('hw-field hw-date-fields', className)}
    data-size={size} data-variant={variant}
    aria-labelledby={props['aria-labelledby'] ?? (legend !== undefined ? undefined : field['aria-labelledby'])}
    aria-describedby={descriptionIds(field['aria-describedby'], hint ? `${decoration}-hint` : undefined, shownError ? `${decoration}-error` : undefined)}
    aria-invalid={error ? true : field['aria-invalid']}>
    {legend !== undefined && <legend className={labelHidden ? 'hw-label hw-sr-only' : 'hw-label'}>{legend}{needed && requiredMarker}</legend>}
    <div className="hw-date-fields-inputs">{DATE_FIELD_PARTS.map(part => <label key={part} className="hw-date-fields-part" data-part={part}>
      {labels[part] !== undefined && <span className="hw-label">{labels[part]}</span>}
      <PartInput ref={node => { inputs.current[part] = node; if (part === 'day') day.current = node; }} id={`${id}-${part}`} form={form} readOnly={readOnly} autoComplete={getDateFieldAutocomplete(autoComplete, part, calendar)}
        data-size={size} data-variant={variant}
        aria-required={needed || undefined} aria-invalid={(reported ? state.part === part : failed) || undefined} value={state.parts[part]}
        onChange={event => type(part, event.currentTarget)}
        onCompositionStart={() => { composing.current = true; }} onCompositionEnd={event => { composing.current = false; type(part, event.currentTarget); }} />
    </label>)}</div>
    {name && <input type="hidden" name={name} form={form} value={state.value} />}
    {hint && <p className="hw-hint" id={`${decoration}-hint`}>{hint}</p>}
    {shownError && <p className="hw-error" id={`${decoration}-error`} role={error ? undefined : 'alert'}>{shownError}</p>}
  </fieldset>;
}
