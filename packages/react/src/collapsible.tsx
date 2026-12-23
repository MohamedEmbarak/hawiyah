'use client';
import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { useDetails } from './details.js';
import { cx, focusSummary, useControllable, useRootRef } from './shared.js';

/** `label` is the content of the summary. */
export interface CollapsibleProps extends Omit<ComponentPropsWithRef<'details'>, 'open' | 'onToggle'> { label: ReactNode; open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; disabled?: boolean }
export function Collapsible({ label, open: controlled, defaultOpen = false, onOpenChange, disabled = false, name, children, className, ref, ...props }: CollapsibleProps) {
  const id = useId(), [element, setElement] = useRootRef(ref, focusSummary);
  const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  const { details, summary, content } = useDetails(element, { open, disabled, name, request: next => setOpen(held => next ?? !held) });
  return <details {...props} {...details} ref={setElement} className={cx('hw-collapsible', className)}>
    <summary {...summary} className="hw-collapsible-trigger" aria-controls={`${id}-content`}>{label}</summary>
    <div ref={content} className="hw-collapsible-content" id={`${id}-content`}>{children}</div>
  </details>;
}
