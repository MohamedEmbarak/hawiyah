'use client';
import { useContext } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx, rootLabel, StepperOwner, text } from './shared.js';
import type { RootName } from './shared.js';

export interface StepItem { value: string; label: ReactNode; description?: ReactNode; status?: 'complete' | 'current' | 'upcoming' }
interface StepperBaseProps<Item extends StepItem> extends ComponentPropsWithRef<'ol'> {
  items: readonly Item[]; current?: string;
  /** Zero-based active step; -1 means not started, items.length means complete. Overrides current. */
  activeIndex?: number;
  /** Visually hidden state text after the label of a complete step. */
  completeLabel?: string;
  /** Visually hidden state text after the label of an upcoming step. */
  upcomingLabel?: string;
}
export type StepperProps<Item extends StepItem = StepItem> = StepperBaseProps<Item> & RootName;
export function Stepper<Item extends StepItem = StepItem>({ items, current, activeIndex, completeLabel, upcomingLabel, label, className, ...props }: StepperProps<Item>) {
  const owner = useContext(StepperOwner);
  const stateText = { complete: text(owner, 'completeLabel', completeLabel), upcoming: text(owner, 'upcomingLabel', upcomingLabel), current: undefined };
  const requested = activeIndex ?? items.findIndex(item => item.value === current);
  const index = Number.isInteger(requested) && requested >= -1 && requested <= items.length ? requested : -1;
  return <ol {...props} className={cx('hw-stepper', className)} aria-label={rootLabel(owner, props, label)}>{items.map((item, itemIndex) => {
    const status = item.status ?? (itemIndex === index ? 'current' : index > itemIndex ? 'complete' : 'upcoming');
    return <li key={item.value} className="hw-step" data-state={status} aria-current={status === 'current' ? 'step' : undefined}><span>{item.label}</span>{stateText[status] && <span className="hw-sr-only" data-hw-step-status="">{stateText[status]}</span>}{item.description && <p className="hw-hint">{item.description}</p>}</li>;
  })}</ol>;
}
