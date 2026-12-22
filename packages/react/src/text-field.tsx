'use client';
import type { ComponentPropsWithRef } from 'react';
import { ControlField, InputControl, isDecorated } from './shared.js';
import type { FieldAppearance, FieldDecoration } from './shared.js';

export interface TextFieldProps extends Omit<ComponentPropsWithRef<'input'>, 'size'>, FieldDecoration, FieldAppearance {}
export function TextField(all: TextFieldProps) {
  const { label, hint, error, size = 'md', variant = 'outline', ...props } = all;
  const control = <InputControl {...props} data-size={size} data-variant={variant} />;
  if (!isDecorated(all)) return control;
  return <ControlField label={label} hint={hint} error={error} required={props.required} controlId={props.id}>{control}</ControlField>;
}
