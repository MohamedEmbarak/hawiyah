'use client';
import type { ComponentPropsWithRef } from 'react';
import { cx, ControlField, isDecorated, useControlRef, useFieldControl, useFieldValueRef } from './shared.js';
import type { FieldAppearance, FieldDecoration } from './shared.js';

export interface TextareaProps extends ComponentPropsWithRef<'textarea'>, FieldDecoration, FieldAppearance {}
function TextareaControl({ size = 'md', variant = 'outline', ...props }: Omit<TextareaProps, keyof FieldDecoration>) {
  const [element, assign] = useControlRef(props.ref);
  const field = useFieldControl(props, element);
  const ref = useFieldValueRef(assign);
  return <textarea {...props} {...field} ref={ref} className={cx('hw-textarea', props.className)} data-size={size} data-variant={variant} />;
}
export function Textarea(all: TextareaProps) {
  const { label, hint, error, ...props } = all;
  if (!isDecorated(all)) return <TextareaControl {...props} />;
  return <ControlField label={label} hint={hint} error={error} required={props.required} controlId={props.id}><TextareaControl {...props} /></ControlField>;
}
