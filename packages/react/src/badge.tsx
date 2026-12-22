'use client';
import type { ComponentPropsWithRef } from 'react';
import { cx } from './shared.js';

export interface BadgeProps extends ComponentPropsWithRef<'span'> { tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info'; variant?: 'soft' | 'outline' | 'dot' }
export function Badge({ tone = 'neutral', variant, className, ...props }: BadgeProps) { return <span {...props} className={cx('hw-badge', className)} data-tone={tone} data-variant={variant ?? (props as Record<string, unknown>)['data-variant']} />; }
