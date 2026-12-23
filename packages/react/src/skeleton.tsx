'use client';
import type { ComponentPropsWithRef } from 'react';
import { cx } from './shared.js';

/** Decorative placeholder; size it with style or className. */
export interface SkeletonProps extends ComponentPropsWithRef<'span'> { variant?: 'text' | 'circle' }
export function Skeleton({ variant, className, ...props }: SkeletonProps) { return <span aria-hidden="true" {...props} data-variant={variant ?? (props as Record<string, unknown>)['data-variant']} className={cx('hw-skeleton', className)} />; }
