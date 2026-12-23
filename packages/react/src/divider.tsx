'use client';
import type { ComponentPropsWithRef } from 'react';
import { cx } from './shared.js';

export interface DividerProps extends ComponentPropsWithRef<'hr'> {
  tone?: 'neutral' | 'primary' | 'gold' | 'tertiary';
  orientation?: 'horizontal' | 'vertical';
}
export function Divider({ className, tone, orientation, ...props }: DividerProps) {
  return <hr data-tone={tone} aria-orientation={orientation} {...props} className={cx('hw-divider', className)} />;
}
