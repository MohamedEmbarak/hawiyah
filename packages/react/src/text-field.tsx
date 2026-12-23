'use client';
import type { ComponentPropsWithRef } from 'react';
import { controlAttributes, FieldLayout, InputControl, splitDecoration, useFieldControl } from './field.js';
import type { FieldAppearance, FieldDecoration } from './field.js';
import { InputBox } from './input-box.js';
import type { InputIcons } from './input-box.js';
import { useControlRef } from './shared.js';

/** The native input with its frame: what every component with one offers. */
export interface InputFieldProps extends Omit<ComponentPropsWithRef<'input'>, 'size'>, FieldDecoration, FieldAppearance {}
export interface TextFieldProps extends InputFieldProps, InputIcons {}
export function TextField(all: TextFieldProps) {
  const [decoration, { size, variant, icon: _icon, iconEnd: _iconEnd, ...props }] = splitDecoration(all);
  const [element, ref] = useControlRef(props.ref);
  const field = useFieldControl(decoration, { ...props, size, variant }, { element });
  return <FieldLayout field={field} bare><InputBox given={all}><InputControl {...props} {...controlAttributes(field)} data-size={field.size} data-variant={field.variant} ref={ref} /></InputBox></FieldLayout>;
}
