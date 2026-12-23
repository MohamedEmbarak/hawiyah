'use client';
import type { ComponentPropsWithRef } from 'react';
import { cx, rootLabel } from './shared.js';
import type { RootName } from './shared.js';

export type ButtonGroupProps = ComponentPropsWithRef<'div'> & { variant?: 'default' | 'attached'; orientation?: 'horizontal' | 'vertical'; 'data-variant'?: string; 'data-orientation'?: string } & RootName;
export function ButtonGroup({ label, variant, orientation, className, ...props }: ButtonGroupProps) { return <div {...props} data-variant={variant ?? props['data-variant']} data-orientation={orientation ?? props['data-orientation']} role="group" aria-label={rootLabel('ButtonGroup', props, label)} className={cx('hw-button-group', className)} />; }
