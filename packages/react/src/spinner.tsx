'use client';
import type { ComponentPropsWithRef } from 'react';
import { cx, text } from './shared.js';
import type { RootName } from './shared.js';

/** A spinner marked aria-hidden by the application is decorative and needs no name. */
export type SpinnerProps = ComponentPropsWithRef<'span'> & { size?: 'sm' | 'lg' } & (RootName | { label?: string; 'aria-hidden': true | 'true' });
export function Spinner({ label, size, className, children, ...props }: SpinnerProps) { const decorative = props['aria-hidden'] === true || props['aria-hidden'] === 'true'; const name = decorative ? undefined : hasTextOrAria(props) ? label : text('Spinner', 'label', label); return <span {...props} role="status" data-size={size ?? (props as Record<string, unknown>)['data-size']} className={cx('hw-spinner', className)}>{name && <span className="hw-sr-only">{name}</span>}{children}</span>; }
const hasTextOrAria = (props: { 'aria-label'?: string; 'aria-labelledby'?: string }) => Boolean(props['aria-label']?.trim() || props['aria-labelledby']?.trim());
