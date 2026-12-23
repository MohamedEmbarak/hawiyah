'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx, focusSummary, useControllable, useRootRef, useNativeToggle } from './shared.js';

/** `label` is the content of the summary. */
export interface CollapsibleProps extends Omit<ComponentPropsWithRef<'details'>, 'open' | 'onToggle'> { label: ReactNode; open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; disabled?: boolean }
export function Collapsible({ label, open: controlled, defaultOpen = false, onOpenChange, disabled, children, className, ref, ...props }: CollapsibleProps) {
  const id = useId(); const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange); const toggled = useNativeToggle(open, setOpen);
  const [, assign] = useRootRef(ref, focusSummary);
  return <details {...props} ref={assign} className={cx('hw-collapsible', className)} open={open} onToggle={event => { if (disabled) event.currentTarget.open = open; else toggled(event); }}><summary className="hw-collapsible-trigger" aria-disabled={disabled || undefined} aria-controls={`${id}-content`} onClick={event => { event.preventDefault(); if (!disabled) setOpen(held => !held); }}>{label}</summary><div className="hw-collapsible-content" id={`${id}-content`}>{children}</div></details>;
}
