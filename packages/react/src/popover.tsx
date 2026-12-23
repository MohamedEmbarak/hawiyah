'use client';
import { cloneElement, useEffect, useId, useRef } from 'react';
import type { ButtonHTMLAttributes, ComponentPropsWithRef, ReactElement } from 'react';
import { focusClickedTrigger } from '@hawiyah/core/internal';
import { assignRef, cx, rootLabel, useControllable } from './shared.js';
import type { RootName } from './shared.js';
import { usePanelInView } from './panel.js';

interface PopoverBaseProps extends ComponentPropsWithRef<'div'> { trigger: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>; open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; disabled?: boolean; /** The edge of the trigger that the panel lines up with. */ align?: 'start' | 'end' }
/** `label` (or an aria-label / aria-labelledby prop) names the panel and prints nothing; a visible heading is content of your own. */
export type PopoverProps = PopoverBaseProps & RootName;
export function Popover({ trigger, label, open: controlled, defaultOpen = false, onOpenChange, disabled = false, align = 'start', 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, children, className, ref, onBlur, onKeyDown, ...props }: PopoverProps) {
  const id = useId(); const root = useRef<HTMLDivElement | null>(null); const opener = useRef<HTMLButtonElement | null>(null); const [held, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  // A disabled popup is closed, also while the application keeps it open.
  const open = held && !disabled; useEffect(() => { if (disabled && held) setOpen(false); }, [disabled, held]);
  const name = rootLabel('Popover', { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby }, label); const panel = usePanelInView(open, align);
  useEffect(() => {
    if (!open) return; const doc = root.current?.ownerDocument; const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    doc?.addEventListener('pointerdown', outside); return () => doc?.removeEventListener('pointerdown', outside);
  }, [open, setOpen]);
  return <div {...props} className={cx('hw-popover', className)} data-align={align} ref={node => { root.current = node; assignRef(ref, node); }}
    onBlur={event => { onBlur?.(event); const next = event.relatedTarget as Node | null; if (open && next && !event.currentTarget.contains(next)) setOpen(false); }}
    onKeyDown={event => { onKeyDown?.(event); if (event.key !== 'Escape' || !open || event.defaultPrevented) return; event.preventDefault(); event.stopPropagation(); setOpen(false); (opener.current ?? root.current?.querySelector<HTMLElement>('[aria-expanded][aria-controls]'))?.focus(); }}>
    {cloneElement(trigger, { 'aria-expanded': open, 'aria-controls': `${id}-panel`, disabled: trigger.props.disabled || disabled || undefined, onClick: event => { trigger.props.onClick?.(event); if (!event.defaultPrevented && !disabled) { opener.current = event.currentTarget; focusClickedTrigger(event.currentTarget); setOpen(held => !held); } } })}
    <div ref={panel} id={`${id}-panel`} className="hw-popover-panel" role="region" aria-label={ariaLabelledby ? undefined : name} aria-labelledby={ariaLabelledby} hidden={!open}>{children}</div>
  </div>;
}
