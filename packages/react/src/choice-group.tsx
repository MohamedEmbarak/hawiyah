'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { ComponentPropsWithRef } from 'react';
import type { Option, Orientation } from '@hawiyah/core';
import { hasText, observeReadonlyChoice, setCheckboxGroupValidity } from '@hawiyah/core/internal';
import { GroupLayout, splitDecoration, useFieldControl } from './field.js';
import type { FieldDecoration, FieldName } from './field.js';
import { assignRef, cx } from './shared.js';
import { useFormReset } from './expanded-shared.js';

/** Props shared by RadioGroup and CheckboxGroup. Native attributes go to the fieldset. */
export type ChoiceGroupProps = Omit<ComponentPropsWithRef<'fieldset'>, 'children' | 'defaultValue' | 'onChange'> & Omit<FieldDecoration, 'label'> & FieldName & {
  /** `description` is shown under the label of an option and describes its input. */
  options: readonly Option[];
  /** Hides the legend visually; it stays the accessible name of the group. */
  labelHidden?: boolean;
  orientation?: Orientation;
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
export function ChoiceGroup(all: ChoiceGroupProps & ChoiceGroupState) {
  const [decoration, { component, type, selected, choose, restore, message, options, labelHidden, orientation, name, form, className, ref, ...props }] = splitDecoration(all);
  const group = useRef<HTMLFieldSetElement | null>(null);
  const field = useFieldControl(decoration, props, { element: group, component, group: true });
  const { disabled, readOnly } = field;
  const inputs = () => Array.from(group.current?.querySelectorAll<HTMLInputElement>(`input[type="${type}"]`) ?? []);
  const inputName = type === 'radio' ? name || field.id : name || undefined;
  const validity = message?.(field.required);
  // A layout effect: the frame reads the validity in its effect of the same render.
  useLayoutEffect(() => { if (validity !== undefined) setCheckboxGroupValidity(inputs(), validity); });
  useEffect(() => {
    if (!readOnly) return;
    const guards = inputs().map(observeReadonlyChoice);
    return () => guards.forEach(guard => guard.destroy());
  });
  // A reset is not a reader action: read-only and disabled groups reset too. The extra render writes `checked` back.
  useFormReset(group, restore);
  return <GroupLayout {...props} field={field} labelHidden={labelHidden} id={field.id} ref={node => { group.current = node; assignRef(ref, node); }} className={cx(`hw-field hw-${type}-group`, className)} data-orientation={orientation}>
    <div className="hw-choice-list">{options.map((option, index) => {
      const id = `${field.id}-${index}`;
      const described = hasText(option.description);
      return <label className="hw-choice" htmlFor={id} key={option.value}>
        <input className={`hw-${type}`} type={type} id={id} name={inputName} form={form} value={option.value} checked={selected.includes(option.value)} required={type === 'radio' && field.required ? true : undefined} disabled={disabled || option.disabled} readOnly={readOnly} aria-disabled={readOnly || undefined}
          aria-labelledby={described ? `${id}-label` : undefined} aria-describedby={described ? `${id}-description` : undefined}
          onChange={event => { if (!readOnly) choose(option.value, event.currentTarget.checked); }} />
        {described ? <><span id={`${id}-label`}>{option.label}</span><span className="hw-choice-description" id={`${id}-description`}>{option.description}</span></> : option.label}
      </label>;
    })}</div>
  </GroupLayout>;
}
