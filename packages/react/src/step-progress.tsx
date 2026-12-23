'use client';
import type { ComponentPropsWithRef } from 'react';
import { getStepProgressState } from '@hawiyah/core/internal';
import { Stepper } from './stepper.js';
import type { StepItem, StepperProps } from './stepper.js';
import { cssValue, cx, ownText, rootLabel, StepperOwner, text } from './shared.js';
import type { RootName } from './shared.js';

interface StepProgressBaseProps<Item extends StepItem> extends Omit<ComponentPropsWithRef<'div'>, 'children'>, Pick<StepperProps, 'onStepSelect'> {
  /** The steps, as in Stepper. The label and the description of the current step are shown in both views, so they hold no id. */
  items: readonly Item[];
  /** Value of the current step. */
  current?: string;
  /** Zero-based active step; -1 means not started, items.length means complete. Overrides current. */
  activeIndex?: number;
  /** Visually hidden state text of a complete step and of an upcoming step in the list. */
  completeLabel?: string;
  upcomingLabel?: string;
  /** State text of a step with an error; required with such a step. It is hidden in the list and visible after the name in the radial view. */
  errorLabel?: string;
  /** Visible text of the place in the sequence, such as "Step 2 of 5". `position` is 0 before the first step and `total` at the last one and at
   * the end, where `complete` is true. */
  getProgressLabel: string | ((position: number, total: number, complete: boolean) => string);
  /** Text for the step before the current one, such as "Previous: {label}". Not rendered on the first step. */
  getPreviousLabel?: string | ((item: Item) => string);
  /** Text for the step after the current one, such as "Next: {label}". Not rendered on the last step. */
  getNextLabel?: string | ((item: Item) => string);
  /** Prints the numbers in the markers and in the decorative ring, for example with the digits of the page; as given without it. */
  formatValue?: (value: number) => string;
  /** responsive shows the list from 60rem and the radial view below it; radial and list show one view at every width. */
  display?: 'responsive' | 'radial' | 'list';
  tone?: 'primary' | 'neutral';
}
/** `label` names the list and the group of the radial view; an aria-label or aria-labelledby replaces it there. */
export type StepProgressProps<Item extends StepItem = StepItem> = StepProgressBaseProps<Item> & RootName;

/** Where the reader is in a sequence of steps: the Stepper list, or a ring with the current step and its neighbours. It moves nothing by itself. */
export function StepProgress<Item extends StepItem = StepItem>({ items, current, activeIndex, completeLabel, upcomingLabel, errorLabel, getProgressLabel, getPreviousLabel, getNextLabel, formatValue, onStepSelect, display = 'responsive', tone = 'primary', label, 'aria-label': ariaLabel, 'aria-labelledby': labelledby, 'aria-describedby': describedby, className, ...props }: StepProgressProps<Item>) {
  const naming = { 'aria-label': rootLabel('StepProgress', { 'aria-label': ariaLabel, 'aria-labelledby': labelledby }, label)!, 'aria-labelledby': labelledby, 'aria-describedby': describedby };
  const state = getStepProgressState(items, current, activeIndex), print = formatValue ?? String;
  const position = text('StepProgress', 'getProgressLabel', getProgressLabel)?.(state.position, state.total, state.complete);
  const previous = state.previous && ownText('StepProgress', 'getPreviousLabel', getPreviousLabel)?.(state.previous);
  const next = state.next && ownText('StepProgress', 'getNextLabel', getNextLabel)?.(state.next);
  // The list reports a missing text of its steps, in the name of this component.
  const wrong = state.current?.status === 'error' ? text('StepProgress', 'errorLabel', errorLabel, 'a step has the status error') : undefined;
  return <div {...props} className={cx('hw-stepper-responsive', className)} data-display={display} data-tone={tone}>
    <StepperOwner value="StepProgress"><Stepper items={items} current={current} activeIndex={activeIndex} completeLabel={completeLabel} upcomingLabel={upcomingLabel} errorLabel={errorLabel} formatValue={formatValue} onStepSelect={onStepSelect} {...naming} /></StepperOwner>
    <div className="hw-stepper-mobile" role="group" {...naming}>
      <span className="hw-stepper-ring" aria-hidden="true" {...cssValue('--hw-step-progress', `${state.progress}%`)}>{`${print(state.position)}/${print(state.total)}`}</span>
      <div className="hw-stepper-summary">
        {position && <p className="hw-stepper-position">{position}</p>}
        {state.current && <strong>{state.current.label}{wrong && <span className="hw-stepper-error">{` ${wrong}`}</span>}</strong>}
        {state.current?.description && <p className="hw-stepper-description">{state.current.description}</p>}
        {previous && <p className="hw-stepper-previous">{previous}</p>}
        {next && <p className="hw-stepper-next">{next}</p>}
      </div>
    </div>
  </div>;
}
