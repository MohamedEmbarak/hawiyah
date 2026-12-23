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
  const initialOpen = useRef(open), rendered = useRef(false);
  const latest = useRef({ open, disabled, request });
  latest.current = { open, disabled, request };
  useLayoutEffect(() => {
    const element = details.current!;
    // The reader, or a link to what is inside, may have opened the element of the server before this script ran.
    const opened = !rendered.current && element.open && !latest.current.open; rendered.current = true;
    if (name) element.setAttribute('name', name); else element.removeAttribute('name');
    const instance = createAccordionMotion(element, content.current!, next => latest.current.request(next), { disabled: () => latest.current.disabled });
    motion.current = instance;
    instance.setOpen(latest.current.open, true);
    if (opened) { element.open = true; instance.nativeToggle(); }
    return () => { instance.destroy(); motion.current = undefined; };
  }, [details, name]);
  useLayoutEffect(() => { motion.current?.setOpen(open); }, [open]);
  useLayoutEffect(() => { motion.current?.refresh(); }, [disabled]);
  return {
    // The browser may have changed `open` in the markup of the server, which is no mistake of the application.
    details: { name, open: initialOpen.current, suppressHydrationWarning: true, onToggle: () => motion.current?.nativeToggle() },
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
