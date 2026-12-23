'use client';
import type { ComponentPropsWithRef } from 'react';
import { cx, rootLabel } from './shared.js';
import type { RootName } from './shared.js';

/** A native meter named by `label` (or aria-label / aria-labelledby); min 0, max 100, value 0 and no regions unless given. */
export type MeterProps = ComponentPropsWithRef<'meter'> & RootName;
export function Meter({ label, className, min = 0, max = 100, value = 0, ...props }: MeterProps) { return <meter {...props} min={min} max={max} value={value} aria-label={rootLabel('Meter', props, label)} className={cx('hw-meter', className)} />; }
