'use client';
import { useId, useRef } from 'react';
import type { HeadingLevelOption } from '@hawiyah/core';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { useDetails } from './details.js';
import { cx, headingTag, useControllable } from './shared.js';

export interface AccordionItem {
  value: string; title: ReactNode; content: ReactNode;
  /** Initially open; read only when neither `expanded` nor `defaultExpanded` is given. */
  open?: boolean;
  /** The reader can reach the title but not open or close the item; the application still can. */
  disabled?: boolean;
}
export interface AccordionProps extends ComponentPropsWithRef<'div'> {
  items: readonly AccordionItem[];
  /** At most one item is open: opening one reports `[value]` once. */
  exclusive?: boolean;
  /** Values of the open items. */
  expanded?: readonly string[]; defaultExpanded?: readonly string[]; onExpandedChange?: (expanded: string[]) => void;
  /** `disabled` for every item. */
  disabled?: boolean;
  /** Level of the titles, 1 to 6: one below the heading before the accordion. `false` prints them as plain text. */
  headingLevel?: HeadingLevelOption;
}
function AccordionDetail({ item, name, open, disabled, headingLevel, request }: { item: AccordionItem; name?: string; open: boolean; disabled: boolean; headingLevel: HeadingLevelOption; request: (open?: boolean) => void }) {
  const element = useRef<HTMLDetailsElement>(null);
  const { details, summary, content } = useDetails(element, { open, disabled, name, request });
  const Heading = headingLevel === false ? undefined : headingTag(headingLevel, 3);
  return <details {...details} ref={element} className="hw-accordion-item">
    <summary {...summary} className="hw-accordion-trigger">{Heading ? <Heading className="hw-accordion-heading">{item.title}</Heading> : item.title}</summary>
    <div ref={content} className="hw-accordion-content">{item.content}</div>
  </details>;
}
export function Accordion({ items, exclusive, expanded, defaultExpanded, onExpandedChange, disabled = false, headingLevel = 3, className, ...props }: AccordionProps) {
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
  return <div {...props} className={cx('hw-accordion', className)}>{items.map(item => <AccordionDetail key={item.value} item={item} name={exclusive ? group : undefined} open={current.includes(item.value)} disabled={disabled || Boolean(item.disabled)} headingLevel={headingLevel} request={open => request(item.value, open)} />)}</div>;
}
