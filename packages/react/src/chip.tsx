'use client';
import { useLayoutEffect, useRef } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { prepareRemovalFocus } from '@hawiyah/core';
import { cx, text } from './shared.js';

interface ChipBaseProps extends ComponentPropsWithRef<'span'> { disabled?: boolean; tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info'; variant?: 'soft' | 'outline'; size?: 'sm' | 'lg' }
/** `removeLabel` names the remove button rendered with `onRemove`. */
export type ChipProps = ChipBaseProps & ({ onRemove?: undefined; removeLabel?: string } | { onRemove?: () => void; removeLabel: string });
/** Removing a chip whose button has focus moves focus to the next (else previous) chip's button; with no chip left the application places it. */
export function Chip({ onRemove, removeLabel, disabled, tone = 'neutral', variant, size, children, className, ...props }: ChipProps) {
  const pending = useRef<(() => void) | undefined>(undefined);
  // The cleanup runs before React detaches the node, hence the microtask.
  useLayoutEffect(() => () => { const run = pending.current; if (run) queueMicrotask(run); }, []);
  const data = props as Record<string, unknown>;
  return <span {...props} className={cx('hw-chip', className)} data-tone={tone} data-variant={variant ?? data['data-variant']} data-size={size ?? data['data-size']}>{children}{onRemove && <button type="button" disabled={disabled} aria-label={text('Chip', 'removeLabel', removeLabel, 'onRemove is given')} onClick={event => { const chip = event.currentTarget.parentElement!; pending.current = chip.parentElement ? prepareRemovalFocus(chip.parentElement, event.currentTarget, { item: ':scope > .hw-chip', control: ':scope > button' }) : undefined; onRemove(); }}><span className="hw-icon" data-icon="cancel-01" data-size="md" aria-hidden="true" /></button>}</span>;
}
