'use client';
import type { CheckboxProps } from './checkbox.js';
import { Choice } from './choice.js';

export type SwitchProps = Omit<CheckboxProps, 'indeterminate'>;
export function Switch(props: SwitchProps) { return <Choice {...props} kind="switch" />; }
