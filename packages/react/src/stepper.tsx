'use client';
import { useContext } from 'react';
import type { ComponentPropsWithRef, MouseEvent, ReactNode } from 'react';
import { getStepControl, getStepStates, isStepChosen } from '@hawiyah/core/internal';
import { cx, rootLabel, StepperOwner, text } from './shared.js';
import type { RootName } from './shared.js';

export interface StepItem {
  value: string;
  /** The name of the step. It can be the content of a link or a button, so it holds no control. */
  label: ReactNode;
  description?: ReactNode;
  /** Replaces the state that follows from the place of the step. A step with an error is not complete; at the current place it stays the current one. */
  status?: 'complete' | 'current' | 'upcoming' | 'error';
  /** Address of the step, for a form with one page for each step. The name of the step is then a link. */
  href?: string;
  /** `true` lets the reader go to a step that is still upcoming, `false` keeps the name of any step plain text. */
  selectable?: boolean;
}
interface StepperBaseProps extends ComponentPropsWithRef<'ol'> {
  items: readonly StepItem[]; current?: string;
  /** Zero-based active step; -1 means not started, items.length means complete. Overrides current. */
  activeIndex?: number;
  /** Visually hidden state text after the label of a complete step. */
  completeLabel?: string;
  /** Visually hidden state text after the label of an upcoming step. */
  upcomingLabel?: string;
  /** Visually hidden state text after the label of a step with an error; required with such a step. */
  errorLabel?: string;
  /** Prints the number in the marker of a step, for example with the digits of the page; as given without it. */
  formatValue?: (value: number) => string;
  /** `vertical` puts the steps below each other at every width, as every stepper does below 40rem. */
  orientation?: 'horizontal' | 'vertical';
  /** `bottom` puts the name and the description under the marker of a horizontal stepper. */
  labelPlacement?: 'end' | 'bottom';
  /** The reader chose a complete step, or an upcoming one with `selectable: true`. The names of those steps and of the current one are buttons with it.
   * The application answers with the next `current`; the stepper moves nothing by itself. */
  onStepSelect?: (value: string) => void;
}
export type StepperProps = StepperBaseProps & RootName;
export function Stepper({ items, current, activeIndex, completeLabel, upcomingLabel, errorLabel, formatValue, orientation, labelPlacement, onStepSelect, label, className, ...props }: StepperProps) {
  const owner = useContext(StepperOwner), states = getStepStates(items, current, activeIndex);
  const stateText = {
    complete: text(owner, 'completeLabel', completeLabel), upcoming: text(owner, 'upcomingLabel', upcomingLabel), current: undefined,
    error: states.some(({ status }) => status === 'error') ? text(owner, 'errorLabel', errorLabel, 'a step has the status error') : undefined,
  };
  return <ol {...props} className={cx('hw-stepper', className)} data-orientation={orientation === 'vertical' ? orientation : undefined} data-label-placement={labelPlacement === 'bottom' ? labelPlacement : undefined} aria-label={rootLabel(owner, props, label)}>{items.map((item, index) => {
    const { status, current } = states[index]!, control = getStepControl(item, status, !!onStepSelect), place = current ? 'step' as const : undefined;
    const state = stateText[status] && <span className="hw-sr-only" data-hw-step-status="">{` ${stateText[status]}`}</span>;
    const trigger = control && { className: 'hw-step-trigger', 'aria-current': place, onClick: (event: MouseEvent) => { if (isStepChosen(event, control, current)) onStepSelect?.(item.value); } };
    return <li key={item.value} className="hw-step" data-state={status} data-hw-step-number={formatValue?.(index + 1)} aria-current={trigger ? undefined : place}>
      {!trigger ? <><span>{item.label}</span>{state}</> : control === 'link' ? <a {...trigger} href={item.href}>{item.label}{state}</a> : <button {...trigger} type="button">{item.label}{state}</button>}
      {item.description && <p className="hw-hint">{item.description}</p>}
    </li>;
  })}</ol>;
}
