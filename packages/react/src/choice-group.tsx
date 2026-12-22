'use client';
import { useEffect, useId, useRef, useState } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { Option, Orientation } from '@hawiyah/core';
import { hasText, observeReadonlyChoice, setCheckboxGroupValidity } from '@hawiyah/core/internal';
import { assignRef, cx, descriptionIds, requiredMarker, text, useFieldControl, useFieldId } from './shared.js';
import type { FieldName } from './shared.js';
import { useFormReset } from './expanded-shared.js';

/** Props shared by RadioGroup and CheckboxGroup. Native attributes go to the fieldset. */
export type ChoiceGroupProps = Omit<ComponentPropsWithRef<'fieldset'>, 'children' | 'defaultValue' | 'onChange'> & FieldName & {
  /** `description` is shown under the label of an option and describes its input. */
  options: readonly Option[];
  /** Hides the legend visually; it stays the accessible name of the group. */
  labelHidden?: boolean;
  orientation?: Orientation;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  readOnly?: boolean;
};
interface ChoiceGroupState {
  component: string;
  type: 'radio' | 'checkbox';
  selected: readonly string[];
  choose: (value: string, checked: boolean) => void;
  restore: () => void;
  /** Custom validity of a required checkbox group without a choice. */
  message?: (required: boolean | undefined) => string;
}
/** The one fieldset of RadioGroup and CheckboxGroup. Internal: not exported from index.ts. */
export function ChoiceGroup({ component, type, selected, choose, restore, message, ...props }: ChoiceGroupProps & ChoiceGroupState) {
  const { options, label, labelHidden = false, orientation = 'vertical', hint, error, name, form, required, readOnly, disabled, className, ref, ...native } = props;
  const group = useRef<HTMLFieldSetElement | null>(null);
  const field = useFieldControl({ ...native, required }, group);
  const generated = `hw-${useId()}`;
  // Inside a Field the group takes its id; the ids of the Field's own hint and error stay with the Field.
  const decorationId = useFieldId() === undefined ? field.id : generated;
  const labelledBy = hasText(label) ? native['aria-labelledby'] : field['aria-labelledby'];
  const legend = hasText(native['aria-label']) || hasText(labelledBy) ? label : text(component, 'label', label);
  const [failed, setFailed] = useState(false);
  const inputs = () => Array.from(group.current?.querySelectorAll<HTMLInputElement>(`input[type="${type}"]`) ?? []);
  const inputName = type === 'radio' ? name || field.id : name || undefined;
  const validity = message?.(field.required);
  useEffect(() => {
    if (validity !== undefined) setCheckboxGroupValidity(inputs(), validity);
    // A disabled group is not validated, and the `required` of its radios stays.
    if (failed && inputs().every(input => input.matches(':disabled') || input.validity.valid)) setFailed(false);
  });
  useEffect(() => {
    if (!readOnly) return;
    const guards = inputs().map(observeReadonlyChoice);
    return () => guards.forEach(guard => guard.destroy());
  });
  // A reset is not a reader action: read-only and disabled groups reset too. The extra render writes `checked` back.
  useFormReset(group, () => { setFailed(false); restore(); });
  return <fieldset {...native} id={field.id} ref={node => { group.current = node; assignRef(ref, node); }} className={cx(`hw-field hw-${type}-group`, className)} data-orientation={orientation} disabled={disabled}
    aria-labelledby={labelledBy} aria-describedby={descriptionIds(field['aria-describedby'], hint ? `${decorationId}-hint` : undefined, error ? `${decorationId}-error` : undefined)} aria-invalid={error || failed ? true : field['aria-invalid']}>
    {hasText(legend) && <legend className={labelHidden ? 'hw-label hw-sr-only' : 'hw-label'}>{legend}{field.required && requiredMarker}</legend>}
    <div className="hw-choice-list">{options.map((option, index) => {
      const id = `${field.id}-${index}`;
      const described = hasText(option.description);
      return <label className="hw-choice" htmlFor={id} key={option.value}>
        <input className={`hw-${type}`} type={type} id={id} name={inputName} form={form} value={option.value} checked={selected.includes(option.value)} required={type === 'radio' && field.required ? true : undefined} disabled={disabled || option.disabled} readOnly={readOnly} aria-disabled={readOnly || undefined}
          aria-labelledby={described ? `${id}-label` : undefined} aria-describedby={described ? `${id}-description` : undefined}
          onInvalid={() => setFailed(true)} onChange={event => { if (!readOnly) choose(option.value, event.currentTarget.checked); }} />
        {described ? <><span id={`${id}-label`}>{option.label}</span><span className="hw-choice-description" id={`${id}-description`}>{option.description}</span></> : option.label}
      </label>;
    })}</div>
    {hint && <p className="hw-hint" id={`${decorationId}-hint`}>{hint}</p>}
    {error && <p className="hw-error" id={`${decorationId}-error`}>{error}</p>}
  </fieldset>;
}
