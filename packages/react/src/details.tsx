'use client';
import { useLayoutEffect, useRef } from 'react';
import { createAccordionMotion } from '@hawiyah/core/internal';
import type { AccordionMotion } from '@hawiyah/core/internal';
import type { MouseEvent, RefObject } from 'react';

interface DetailsState {
  open: boolean; disabled: boolean;
  /** The native group, of which one element is open. */
  name?: string;
  /** What the reader or the browser asks for: this state, or the other one. */
  request: (open?: boolean) => void;
}
/** The `details` element of Accordion and Collapsible: the motion of core and the events that ask for a change. It returns the
 * properties of the element and of its summary, and the ref of its content. */
export function useDetails(details: RefObject<HTMLDetailsElement | null>, { open, disabled, name, request }: DetailsState) {
  const content = useRef<HTMLDivElement>(null);
  const motion = useRef<AccordionMotion | undefined>(undefined);
  const initialOpen = useRef(open);
  const latest = useRef({ open, disabled, request });
  latest.current = { open, disabled, request };
  useLayoutEffect(() => {
    if (name) details.current!.setAttribute('name', name); else details.current!.removeAttribute('name');
    const instance = createAccordionMotion(details.current!, content.current!, next => latest.current.request(next), { disabled: () => latest.current.disabled });
    motion.current = instance;
    instance.setOpen(latest.current.open, true);
    return () => { instance.destroy(); motion.current = undefined; };
  }, [details, name]);
  useLayoutEffect(() => { motion.current?.setOpen(open); }, [open]);
  useLayoutEffect(() => { motion.current?.refresh(); }, [disabled]);
  return {
    details: { name, open: initialOpen.current, onToggle: () => motion.current?.nativeToggle() },
    summary: {
      'aria-disabled': disabled || undefined,
      // A link, button or form control inside a rich title acts on its own and does not toggle.
      onClick: (event: MouseEvent) => {
        if ((event.target as Element).closest('a,button,input,select,textarea')) return;
        event.preventDefault(); if (!disabled) request();
      },
    },
    content,
  };
}
