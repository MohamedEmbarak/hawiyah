'use client';
import type { ComponentPropsWithRef } from 'react';
import type { FieldDecoration } from './shared.js';
import { Choice } from './choice.js';

export interface CheckboxProps extends Omit<ComponentPropsWithRef<'input'>, 'type'>, FieldDecoration { indeterminate?: boolean }
export function Checkbox(props: CheckboxProps) { return <Choice {...props} kind="checkbox" />; }
