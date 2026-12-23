'use client';
import type { ComponentPropsWithRef } from 'react';
import { controlAttributes, FieldLayout, splitDecoration, useFieldControl } from './field.js';
import type { FieldAppearance, FieldDecoration } from './field.js';
import { cx, useControlRef, useFieldValueRef } from './shared.js';

export interface TextareaProps extends ComponentPropsWithRef<'textarea'>, FieldDecoration, FieldAppearance {}
export function Textarea(all: TextareaProps) {
  const [decoration, { size, variant, ...props }] = splitDecoration(all);
  const [element, assign] = useControlRef(props.ref);
  const field = useFieldControl(decoration, { ...props, size, variant }, { element });
  const ref = useFieldValueRef(assign);
  return <FieldLayout field={field} bare><textarea {...props} {...controlAttributes(field)} ref={ref} className={cx('hw-textarea', props.className)} data-size={field.size} data-variant={field.variant} /></FieldLayout>;
}
