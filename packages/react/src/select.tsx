'use client';
import { Children, isValidElement } from 'react';
import type { ComponentPropsWithRef } from 'react';
import type { Option } from '@hawiyah/core';
import { controlAttributes, FieldLayout, splitDecoration, useFieldControl } from './field.js';
import type { FieldAppearance, FieldDecoration } from './field.js';
import { cx, useControlRef, useFieldValueRef } from './shared.js';
import { useFormReset } from './expanded-shared.js';

export interface SelectProps extends Omit<ComponentPropsWithRef<'select'>, 'size'>, FieldDecoration, FieldAppearance { options?: readonly Option[]; placeholder?: string }
export function Select({ options, children, placeholder, size, variant, ...all }: SelectProps) {
  const [decoration, props] = splitDecoration(all);
  const [select, assign] = useControlRef(props.ref);
  const field = useFieldControl(decoration, { ...props, size, variant }, { element: select });
  // A native reset shows the browser default; the extra render writes a controlled `value` back.
  useFormReset(select);
  const ref = useFieldValueRef(assign);
  const hasEmptyOption = options?.some(option => option.value === '') || Children.toArray(children).some(child => isValidElement<{value?: string}>(child) && child.type === 'option' && child.props.value === '');
  return <FieldLayout field={field} bare><select {...props} {...controlAttributes(field)} ref={ref} className={cx('hw-select', props.className)} data-size={field.size} data-variant={field.variant}>{placeholder && !props.multiple && !hasEmptyOption && <option value="">{placeholder}</option>}{options?.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}{children}</select></FieldLayout>;
}
