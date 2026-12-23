import { Component, Input, Output, inject, signal } from '@angular/core';
import type { EventEmitter } from '@angular/core';
import { getStepProgressState } from '@hawiyah/core/internal';
import { forwardedAriaHost } from './host-attributes';
import { HW_STEP_LISTENER, HwStepperComponent } from './stepper';
import type { HwStepItem } from './stepper';
import { HwObservedEmitter } from './platform';
import { HwNamedRoot } from './root-name';
import { HW_TEXT_OWNER, HwTexts } from './text';

/** Where the reader is in a sequence of steps: the Stepper list, or a ring with the current step and its neighbours. It moves
 * nothing by itself. The host is the root. `label`, or an aria-label or aria-labelledby written on the host, names the
 * list and the group of the radial view, one of which is displayed. */
@Component({
  selector: 'hw-step-progress', exportAs: 'hwStepProgress', standalone: true, imports: [HwStepperComponent],
  viewProviders: [{ provide: HW_TEXT_OWNER, useValue: 'hw-step-progress' }, { provide: HW_STEP_LISTENER, useFactory: () => signal(false) }],
  host: { ...forwardedAriaHost, class: 'hw-stepper-responsive', '[attr.data-display]': 'display', '[attr.data-tone]': 'tone' },
  template: `@let shown = state;<hw-stepper [items]="items" [current]="current" [activeIndex]="activeIndex" [completeLabel]="completeLabel" [upcomingLabel]="upcomingLabel" [errorLabel]="errorLabel" [formatValue]="formatValue" [aria-label]="rootName" [aria-labelledby]="ariaLabelledby" [aria-describedby]="ariaDescribedby" (stepSelected)="stepSelected.emit($event)" /><div class="hw-stepper-mobile" role="group" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby"><span class="hw-stepper-ring" aria-hidden="true" [style.--hw-step-progress]="shown.progress + '%'">{{ print(shown.position) }}/{{ print(shown.total) }}</span><div class="hw-stepper-summary">@if (texts.call('getProgressLabel', getProgressLabel, [shown.position, shown.total, shown.complete]); as text) {<p class="hw-stepper-position">{{ text }}</p>}@if (shown.current; as step) {<strong>{{ step.label }}@if (step.status === 'error' && texts.need('errorLabel', errorLabel, 'a step has the status error'); as text) {<span class="hw-stepper-error"> {{ text }}</span>}</strong>@if (step.description) {<p class="hw-stepper-description">{{ step.description }}</p>}}@if (shown.previous && texts.own('getPreviousLabel', getPreviousLabel, [shown.previous]); as text) {<p class="hw-stepper-previous">{{ text }}</p>}@if (shown.next && texts.own('getNextLabel', getNextLabel, [shown.next]); as text) {<p class="hw-stepper-next">{{ text }}</p>}</div></div>`,
})
export class HwStepProgressComponent extends HwNamedRoot {
  protected readonly texts = new HwTexts('hw-step-progress');
  private readonly hasListener = inject(HW_STEP_LISTENER, { self: true });
  @Input({ required: true }) items: readonly HwStepItem[] = [];
  /** Value of the current step. */
  @Input() current?: string;
  /** Overrides current. -1 means not started; items.length means complete. */
  @Input() activeIndex?: number;
  /** State text of a complete step and of an upcoming step in the list. */
  @Input() completeLabel = ''; @Input() upcomingLabel = '';
  /** State text of a step with an error; required with such a step. It is hidden in the list and visible after the name in the radial view. */
  @Input() errorLabel = '';
  /** Visible text of the place in the sequence. `position` is 0 before the first step and `total` at the last one and at the end,
   * where `complete` is true; a string holds the two numbers as `{position}` and `{total}`. */
  @Input({ required: true }) getProgressLabel!: string | ((position: number, total: number, complete: boolean) => string);
  /** Text for the step before the current one, which a string holds as `{label}`. Not rendered on the first step. */
  @Input() getPreviousLabel?: string | ((item: HwStepItem) => string);
  /** Text for the step after the current one, which a string holds as `{label}`. Not rendered on the last step. */
  @Input() getNextLabel?: string | ((item: HwStepItem) => string);
  /** Prints the numbers in the markers and in the decorative ring, for example with the digits of the page; as given without it. */
  @Input() formatValue?: (value: number) => string;
  /** responsive shows the list from 60rem and the radial view below it; radial and list show one view at every width. */
  @Input() display: 'responsive' | 'radial' | 'list' = 'responsive';
  @Input() tone: 'primary' | 'neutral' = 'primary';
  /** As in hw-stepper: the names of the steps that the reader can go to are buttons in the list while a listener is bound. */
  @Output() readonly stepSelected: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasListener.set(observed));
  protected get state() { return getStepProgressState(this.items, this.current, this.activeIndex); }
  protected print(value: number): string { return this.formatValue ? this.formatValue(value) : String(value); }
}
