'use client';
import { useId, useLayoutEffect, useRef } from 'react';
import { createAccordionMotion } from '@hawiyah/core/internal';
import type { AccordionMotion } from '@hawiyah/core/internal';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx, useControllable } from './shared.js';

export interface AccordionItem { value: string; title: ReactNode; content: ReactNode; /** Initially open; read only when neither `expanded` nor `defaultExpanded` is given. */ open?: boolean }
export interface AccordionProps<Item extends AccordionItem = AccordionItem> extends ComponentPropsWithRef<'div'> {
  items: readonly Item[];
  /** At most one item is open: opening one reports `[value]` once. */
  exclusive?: boolean;
  /** Values of the open items. */
  expanded?: readonly string[]; defaultExpanded?: readonly string[]; onExpandedChange?: (expanded: string[]) => void;
}
function AccordionDetail({ item, name, open, setOpen }: { item: AccordionItem; name?: string; open: boolean; setOpen: (open?: boolean) => void }) {
  const details = useRef<HTMLDetailsElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const motion = useRef<AccordionMotion | undefined>(undefined);
  const initialOpen = useRef(open);
  const latest = useRef({ open, setOpen });
  latest.current = { open, setOpen };
  useLayoutEffect(() => {
    if (name) details.current!.setAttribute('name', name); else details.current!.removeAttribute('name');
    const instance = createAccordionMotion(details.current!, content.current!, next => latest.current.setOpen(next));
    motion.current = instance;
    instance.setOpen(latest.current.open, true);
    return () => { instance.destroy(); motion.current = undefined; };
  }, [name]);
  useLayoutEffect(() => { motion.current?.setOpen(open); }, [open]);
  return <details ref={details} className="hw-accordion-item" name={name} open={initialOpen.current} onToggle={() => motion.current?.nativeToggle()}>
    <summary className="hw-accordion-trigger" onClick={event => {
      if ((event.target as Element).closest('a,button,input,select,textarea')) return;
      event.preventDefault(); setOpen();
    }}>{item.title}</summary><div ref={content} className="hw-accordion-content">{item.content}</div>
  </details>;
}
export function Accordion<Item extends AccordionItem = AccordionItem>({ items, exclusive, expanded, defaultExpanded, onExpandedChange, className, ...props }: AccordionProps<Item>) {
  const group = useId();
  const [stored, setExpanded] = useControllable<readonly string[] | undefined>(expanded, defaultExpanded, next => onExpandedChange?.([...next!]));
  // Until an item is toggled, the items with `open` are open, also those that arrive later.
  const shown = (held: readonly string[] | undefined) => { const values = held ?? items.filter(item => item.open).map(item => item.value); return exclusive ? values.slice(0, 1) : values; };
  const current = shown(stored);
  // Without `open` the item is toggled. A peer that closes because another item opened asks for a state that is already
  // held: one change, one report.
  const request = (value: string, open?: boolean) => setExpanded(held => {
    const values = shown(held), opened = values.includes(value);
    if (open === opened) return held;
    return opened ? values.filter(other => other !== value) : exclusive ? [value] : [...values, value];
  });
  return <div {...props} className={cx('hw-accordion', className)}>{items.map(item => <AccordionDetail key={item.value} item={item} name={exclusive ? group : undefined} open={current.includes(item.value)} setOpen={open => request(item.value, open)} />)}</div>;
}
