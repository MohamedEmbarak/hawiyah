'use client';
import type { CheckboxProps } from './checkbox.js';
import { Choice } from './choice.js';

export type RadioProps = Omit<CheckboxProps, 'indeterminate'>;
export function Radio(props: RadioProps) { return <Choice {...props} kind="radio" />; }
