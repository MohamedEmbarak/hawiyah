'use client';
import { cloneElement, useEffect, useId, useRef, useState } from 'react';
import type { ComponentPropsWithRef, HTMLAttributes, ReactElement } from 'react';
import { assignRef } from './shared.js';
import { TooltipTriggerContext } from './tooltip-trigger.js';

export interface TooltipProps extends Omit<ComponentPropsWithRef<'span'>, 'children' | 'content'> {
  children: ReactElement<HTMLAttributes<HTMLElement>>;
  content: string;
  placement?: 'top' | 'bottom' | 'start' | 'end';
  align?: 'start' | 'center' | 'end';
}
export function Tooltip({ children, content, placement = 'top', align = 'start', className, ref, onMouseEnter, onMouseLeave, onFocus, onBlur, onKeyDown, ...props }: TooltipProps) {
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const hovered = useRef(false);
  const focused = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = () => { clearTimeout(hideTimer.current); setOpen(true); };
  const hideAfterPointerTravel = () => {
    clearTimeout(hideTimer.current);
    if (!hovered.current && !focused.current) hideTimer.current = setTimeout(() => setOpen(false), 120);
  };
  useEffect(() => () => clearTimeout(hideTimer.current), []);
  useEffect(() => {
    const doc = root.current?.ownerDocument;
    if (!open || !doc) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault(); event.stopPropagation();
      clearTimeout(hideTimer.current); setOpen(false);
    };
    doc.addEventListener('keydown', escape);
    return () => doc.removeEventListener('keydown', escape);
  }, [open]);
  return <span {...props} data-hw="tooltip" className={className} ref={node => { root.current = node; assignRef(ref, node); }}
    onMouseEnter={event => { onMouseEnter?.(event); hovered.current = true; if (!event.defaultPrevented) show(); }}
    onMouseLeave={event => { onMouseLeave?.(event); hovered.current = false; hideAfterPointerTravel(); }}
    onFocus={event => { onFocus?.(event); focused.current = true; if (!event.defaultPrevented) show(); }}
    onBlur={event => { onBlur?.(event); if (!event.currentTarget.contains(event.relatedTarget as Node | null)) { focused.current = false; hideAfterPointerTravel(); } }}
    onKeyDown={event => { onKeyDown?.(event); if (event.key === 'Escape' && open && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); clearTimeout(hideTimer.current); setOpen(false); } }}>
    <TooltipTriggerContext.Provider value>{cloneElement(children, { 'aria-describedby': [children.props['aria-describedby'], id].filter(Boolean).join(' ') })}</TooltipTriggerContext.Provider>
    <span className="hw-tooltip" role="tooltip" id={id} data-placement={placement} data-align={align} hidden={!open}>{content}</span>
  </span>;
}
