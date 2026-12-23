'use client';
import { cloneElement, useEffect, useId, useRef } from 'react';
import type { ButtonHTMLAttributes, ComponentPropsWithRef, ReactElement } from 'react';
import { focusClickedTrigger } from '@hawiyah/core/internal';
import { cx, rootLabel, useControllable, useRootRef } from './shared.js';
import type { RootName } from './shared.js';
import { usePanelInView } from './panel.js';

interface PopoverBaseProps extends ComponentPropsWithRef<'div'> { trigger: ReactElement<ButtonHTMLAttributes<HTMLButtonElement>>; open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; disabled?: boolean; /** The edge of the trigger that the panel lines up with. */ align?: 'start' | 'end' }
/** `label` (or an aria-label / aria-labelledby prop) names the panel and prints nothing; a visible heading is content of your own. */
export type PopoverProps = PopoverBaseProps & RootName;
const triggerIn = (root: HTMLElement | null) => root?.querySelector<HTMLElement>('[aria-expanded][aria-controls]');
export function Popover({ trigger, label, open: controlled, defaultOpen = false, onOpenChange, disabled = false, align = 'start', 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, children, className, ref, onBlur, onKeyDown, ...props }: PopoverProps) {
  const id = useId(); const [root, assign] = useRootRef(ref, (node, options) => triggerIn(node)?.focus(options)); const opener = useRef<HTMLButtonElement | null>(null); const [open, setOpen] = useControllable(controlled, defaultOpen, onOpenChange);
  const name = rootLabel('Popover', { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby }, label); const panel = usePanelInView(open && !disabled, align);
  useEffect(() => { if (disabled && open) setOpen(false); }, [disabled, open]);
  useEffect(() => {
    if (!open) return; const doc = root.current?.ownerDocument; const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    doc?.addEventListener('pointerdown', outside); return () => doc?.removeEventListener('pointerdown', outside);
  }, [open, setOpen]);
  return <div {...props} className={cx('hw-popover', className)} data-align={align} ref={assign}
    onBlur={event => { onBlur?.(event); const next = event.relatedTarget as Node | null; if (open && next && !event.currentTarget.contains(next)) setOpen(false); }}
    onKeyDown={event => { onKeyDown?.(event); if (event.key !== 'Escape' || !open || event.defaultPrevented) return; event.preventDefault(); event.stopPropagation(); setOpen(false); (opener.current ?? triggerIn(root.current))?.focus(); }}>
    {cloneElement(trigger, { 'aria-expanded': open, 'aria-controls': `${id}-panel`, disabled: trigger.props.disabled || disabled || undefined, onClick: event => { trigger.props.onClick?.(event); if (!event.defaultPrevented && !disabled) { opener.current = event.currentTarget; focusClickedTrigger(event.currentTarget); setOpen(!open); } } })}
    <div ref={panel} id={`${id}-panel`} className="hw-popover-panel" role="region" aria-label={ariaLabelledby ? undefined : name} aria-labelledby={ariaLabelledby} hidden={!open || disabled}>{children}</div>
  </div>;
}
