'use client';
import { Button } from './button.js';
import type { ButtonProps } from './button.js';
import { cx, rootLabel } from './shared.js';

export interface IconButtonProps extends ButtonProps { label: string; shape?: 'square' | 'circle'; 'data-shape'?: string }
export function IconButton({ label, shape, variant = 'ghost', className, children, ...props }: IconButtonProps) { return <Button {...props} variant={variant} data-shape={shape ?? props['data-shape']} aria-label={rootLabel('IconButton', props, label)} className={cx('hw-icon-button', className)}><span aria-hidden="true">{children}</span></Button>; }
