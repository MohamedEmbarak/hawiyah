import { NgTemplateOutlet } from '@angular/common';
import { Component, InjectionToken, Input, Output, inject, signal } from '@angular/core';
import type { EventEmitter, WritableSignal } from '@angular/core';
import { getStepControl, getStepStates, isStepChosen } from '@hawiyah/core/internal';
import type { StepState } from '@hawiyah/core/internal';
import { HwObservedEmitter } from './platform';
import { HW_TEXT_OWNER, HwTexts } from './text';
import { HwNamedRoot } from './root-name';

/** `value` keys the step; `current` of the stepper names the current step by it. */
export interface HwStepItem {
  value: string;
  label: string;
  description?: string;
  /** Replaces the state that follows from the place of the step. A step with an error is not complete; at the current place it stays the current one. */
  status?: 'complete' | 'current' | 'upcoming' | 'error';
  /** Address of the step, for a form with one page for each step. The name of the step is then a link. */
  href?: string;
  /** `true` lets the reader go to a step that is still upcoming, `false` keeps the name of any step plain text. */
  selectable?: boolean;
}
/** Whether the application listens to hw-step-progress, whose template listens to its stepper in any case. */
export const HW_STEP_LISTENER = new InjectionToken<WritableSignal<boolean>>('HW_STEP_LISTENER');
const trigger = `class="hw-step-trigger" [attr.aria-current]="place" (click)="choose($event, step, control, state.current)">{{ step.label }}<ng-container [ngTemplateOutlet]="stateText" [ngTemplateOutletContext]="{$implicit: state.status}" />`;
@Component({ selector: 'hw-stepper', exportAs: 'hwStepper', standalone: true, imports: [NgTemplateOutlet], template: `<ol class="hw-stepper" [attr.data-orientation]="orientation === 'vertical' ? 'vertical' : null" [attr.data-label-placement]="labelPlacement === 'bottom' ? 'bottom' : null" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">@for (step of items; track step.value; let i = $index) {@let state = states[i]!;@let control = controlOf(step, state);@let place = state.current ? 'step' : null;<li class="hw-step" [attr.data-state]="state.status" [attr.data-hw-step-number]="formatValue ? formatValue(i + 1) : null" [attr.aria-current]="control ? null : place">@if (control === 'link') {<a [href]="step.href" ${trigger}</a>} @else if (control) {<button type="button" ${trigger}</button>} @else {<span>{{ step.label }}</span><ng-container [ngTemplateOutlet]="stateText" [ngTemplateOutletContext]="{$implicit: state.status}" />}@if (step.description) {<p class="hw-hint">{{ step.description }}</p>}</li>}</ol><ng-template #stateText let-status>@if (textOf(status); as text) {<span class="hw-sr-only" data-hw-step-status> {{ text }}</span>}</ng-template>` })
export class HwStepperComponent extends HwNamedRoot {
  protected readonly texts = new HwTexts(inject(HW_TEXT_OWNER, { optional: true }) ?? 'hw-stepper');
  private readonly progressListener = inject(HW_STEP_LISTENER, { optional: true });
  private readonly hasListener = signal(false);
  @Input() items: readonly HwStepItem[] = [];
  /** Value of the current step. Without it and without activeIndex no step is current. */
  @Input() current?: string;
  /** Overrides current. -1 means not started; items.length means complete. */
  @Input() activeIndex?: number;
  /** State text of a complete step and of an upcoming step, for readers who do not see the check mark and the colour. */
  @Input() completeLabel = ''; @Input() upcomingLabel = '';
  /** State text of a step with an error; required with such a step. */
  @Input() errorLabel = '';
  /** Prints the number in the marker of a step, for example with the digits of the page; as given without it. */
  @Input() formatValue?: (value: number) => string;
  /** `vertical` puts the steps below each other at every width, as every stepper does below 40rem. */
  @Input() orientation: 'horizontal' | 'vertical' = 'horizontal';
  /** `bottom` puts the name and the description under the marker of a horizontal stepper. */
  @Input() labelPlacement: 'end' | 'bottom' = 'end';
  /** The value of a complete step that the reader chose, or of an upcoming one with `selectable: true`. The names of those steps and of the current
   * one are buttons while a listener is bound. The application answers with the next `current`; the stepper moves nothing by itself. */
  @Output() readonly stepSelected: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasListener.set(observed));
  protected get states(): StepState[] { return getStepStates(this.items, this.current, this.activeIndex); }
  protected controlOf(step: HwStepItem, { status }: StepState) { return getStepControl(step, status, (this.progressListener ?? this.hasListener)()); }
  protected choose(event: MouseEvent, step: HwStepItem, control: 'link' | 'button', current: boolean): void { if (isStepChosen(event, control, current)) this.stepSelected.emit(step.value); }
  /** The current step is exposed by aria-current; the other states by their text. */
  protected textOf(status: StepState['status']): string | null {
    return status === 'complete' ? this.texts.need('completeLabel', this.completeLabel) : status === 'upcoming' ? this.texts.need('upcomingLabel', this.upcomingLabel) : status === 'error' ? this.texts.need('errorLabel', this.errorLabel, 'a step has the status error') : null;
  }
}
