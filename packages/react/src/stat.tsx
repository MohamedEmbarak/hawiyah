'use client';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx } from './shared.js';

/** `value` and `trend` accept rich content, such as the riyal pattern of docs/saudi-riyal.md. */
export interface StatProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> { label: ReactNode; value: ReactNode; description?: ReactNode; trend?: ReactNode; tone?: 'neutral' | 'success' | 'danger'; variant?: 'plain'; trendTone?: 'success' | 'danger' }
export function Stat({ label, value, description, trend, tone, variant, trendTone, children, className, ...props }: StatProps) { const data = props as Record<string, unknown>; return <div {...props} data-tone={tone ?? data['data-tone']} data-variant={variant ?? data['data-variant']} className={cx('hw-stat', className)}><span className="hw-stat-label">{label}</span><strong className="hw-stat-value">{value}</strong>{description && <p className="hw-stat-description">{description}</p>}{trend && <span className="hw-stat-trend" data-tone={trendTone}>{trend}</span>}{children}</div>; }
