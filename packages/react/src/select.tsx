'use client';
import { Children, isValidElement } from 'react';
import type { ComponentPropsWithRef } from 'react';
import type { Option } from '@hawiyah/core';
import { cx, ControlField, isDecorated, useControlRef, useFieldControl, useFieldValueRef } from './shared.js';
import type { FieldAppearance, FieldDecoration } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export interface SelectProps extends Omit<ComponentPropsWithRef<'select'>, 'size'>, FieldDecoration, FieldAppearance { options?: readonly Option[]; placeholder?: string }
function SelectControl({ options, children, placeholder, size = 'md', variant = 'outline', ...props }: SelectProps) {
  const [select, assign] = useControlRef(props.ref);
  const field = useFieldControl(props, select);
  // A native reset shows the browser default; the extra render writes a controlled `value` back.
  useFormReset(select);
  const ref = useFieldValueRef(assign);
  const hasEmptyOption = options?.some(option => option.value === '') || Children.toArray(children).some(child => isValidElement<{value?: string}>(child) && child.type === 'option' && child.props.value === '');
  return <select {...props} {...field} ref={ref} className={cx('hw-select', props.className)} data-size={size} data-variant={variant}>{placeholder && !props.multiple && !hasEmptyOption && <option value="">{placeholder}</option>}{options?.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}{children}</select>;
}
export function Select(all: SelectProps) {
  const { label, hint, error, ...props } = all;
  if (!isDecorated(all)) return <SelectControl {...props} />;
  return <ControlField label={label} hint={hint} error={error} required={props.required} controlId={props.id}><SelectControl {...props} /></ControlField>;
}
