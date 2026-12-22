'use client';
import type { ComponentPropsWithRef } from 'react';
import { cx, rootLabel } from './shared.js';
import type { RootName } from './shared.js';

/** A native progress named by `label` (or aria-label / aria-labelledby); without `value` it is indeterminate. */
export type ProgressProps = ComponentPropsWithRef<'progress'> & { size?: 'sm' | 'lg' } & RootName;
export function Progress({ label, size, className, max = 100, ...props }: ProgressProps) { return <progress {...props} max={max} data-size={size ?? (props as Record<string, unknown>)['data-size']} className={cx('hw-progress', className)} aria-label={rootLabel('Progress', props, label)} />; }
