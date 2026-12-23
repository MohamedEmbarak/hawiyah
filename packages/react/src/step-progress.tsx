'use client';
import type { ComponentPropsWithRef, CSSProperties } from 'react';
import { getStepProgressState } from '@hawiyah/core/internal';
import { Stepper } from './stepper.js';
import type { StepItem } from './stepper.js';
import { cx, ownText, rootLabel, StepperOwner, text } from './shared.js';
import type { RootName } from './shared.js';

interface StepProgressBaseProps<Item extends StepItem> extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** The steps, as in Stepper. The label of the current step is shown in both views, so it holds no id. */
  items: readonly Item[];
  /** Value of the current step. */
  current?: string;
  /** Zero-based active step; -1 means not started, items.length means complete. Overrides current. */
  activeIndex?: number;
  /** Visually hidden state text of a complete step and of an upcoming step in the list. */
  completeLabel?: string;
  upcomingLabel?: string;
  /** Visible text of the place in the sequence, such as "Step 2 of 5". `position` is 0 before the first step and `total` once all are complete. */
  getProgressLabel: string | ((position: number, total: number) => string);
  /** Text for the step after the current one, such as "Next: {label}". Not rendered on the last step. */
  getNextLabel?: string | ((item: Item) => string);
  /** Prints the two numbers inside the decorative ring, for example with the digits of the page; as given without it. */
  formatValue?: (value: number) => string;
  /** responsive shows the list from 60rem and the radial view below it; radial and list show one view at every width. */
  display?: 'responsive' | 'radial' | 'list';
  tone?: 'primary' | 'neutral';
}
/** `label` names the list and the group of the radial view; an aria-label or aria-labelledby replaces it there. */
export type StepProgressProps<Item extends StepItem = StepItem> = StepProgressBaseProps<Item> & RootName;

/** Where the reader is in a sequence of steps: the Stepper list, or a ring with the current and the next step. It moves nothing by itself. */
export function StepProgress<Item extends StepItem = StepItem>({ items, current, activeIndex, completeLabel, upcomingLabel, getProgressLabel, getNextLabel, formatValue = String, display = 'responsive', tone = 'primary', label, 'aria-label': ariaLabel, 'aria-labelledby': labelledby, className, ...props }: StepProgressProps<Item>) {
  const name = rootLabel('StepProgress', { 'aria-label': ariaLabel, 'aria-labelledby': labelledby }, label)!;
  const complete = text('StepProgress', 'completeLabel', completeLabel), upcoming = text('StepProgress', 'upcomingLabel', upcomingLabel);
  const state = getStepProgressState(items, current, activeIndex);
  const position = text('StepProgress', 'getProgressLabel', getProgressLabel)?.(state.position, state.total);
  const next = state.next && ownText('StepProgress', 'getNextLabel', getNextLabel)?.(state.next);
  return <div {...props} className={cx('hw-stepper-responsive', className)} data-display={display} data-tone={tone}>
    <StepperOwner value="StepProgress"><Stepper items={items} current={current} activeIndex={activeIndex} completeLabel={complete} upcomingLabel={upcoming} aria-label={name} aria-labelledby={labelledby} /></StepperOwner>
    <div className="hw-stepper-mobile" role="group" aria-label={name} aria-labelledby={labelledby}>
      <span className="hw-stepper-ring" aria-hidden="true" style={{ '--hw-step-progress': `${state.progress}%` } as CSSProperties}>{`${formatValue(state.position)}/${formatValue(state.total)}`}</span>
      <div className="hw-stepper-summary">
        {position && <p className="hw-stepper-position">{position}</p>}
        {state.current && <strong>{state.current.label}</strong>}
        {next && <p className="hw-stepper-next">{next}</p>}
      </div>
    </div>
  </div>;
}
