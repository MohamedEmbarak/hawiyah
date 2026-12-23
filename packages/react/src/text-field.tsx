'use client';
import type { ComponentPropsWithRef } from 'react';
import { controlAttributes, FieldLayout, InputControl, splitDecoration, useFieldControl } from './field.js';
import type { FieldAppearance, FieldDecoration } from './field.js';
import { useControlRef } from './shared.js';

export interface TextFieldProps extends Omit<ComponentPropsWithRef<'input'>, 'size'>, FieldDecoration, FieldAppearance {}
export function TextField(all: TextFieldProps) {
  const [decoration, { size, variant, ...props }] = splitDecoration(all);
  const [element, ref] = useControlRef(props.ref);
  const field = useFieldControl(decoration, { ...props, size, variant }, { element });
  return <FieldLayout field={field} bare><InputControl {...props} {...controlAttributes(field)} data-size={field.size} data-variant={field.variant} ref={ref} /></FieldLayout>;
}
