import { Component, Input } from '@angular/core';
import { getStepProgressState } from '@hawiyah/core/internal';
import { forwardedAriaHost } from './host-attributes';
import { HwStepperComponent } from './stepper';
import type { HwStepItem } from './stepper';
import { HwNamedRoot } from './root-name';
import { HW_TEXT_OWNER, HwTexts } from './text';

/** Where the reader is in a sequence of steps: the Stepper list, or a ring with the current and the next step. It moves
 * nothing by itself. The host is the root. `label`, or an aria-label or aria-labelledby written on the host, names the
 * list and the group of the radial view, one of which is displayed. */
@Component({
  selector: 'hw-step-progress', exportAs: 'hwStepProgress', standalone: true, imports: [HwStepperComponent], viewProviders: [{ provide: HW_TEXT_OWNER, useValue: 'hw-step-progress' }],
  host: { ...forwardedAriaHost, class: 'hw-stepper-responsive', '[attr.data-display]': 'display', '[attr.data-tone]': 'tone' },
  template: `@if (state; as state) {<hw-stepper [items]="items" [current]="current" [activeIndex]="activeIndex" [completeLabel]="texts.need('completeLabel', completeLabel) ?? ''" [upcomingLabel]="texts.need('upcomingLabel', upcomingLabel) ?? ''" [aria-label]="rootName" [aria-labelledby]="ariaLabelledby" [aria-describedby]="ariaDescribedby" /><div class="hw-stepper-mobile" role="group" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby"><span class="hw-stepper-ring" aria-hidden="true" [style.--hw-step-progress]="state.progress + '%'">{{ print(state.position) }}/{{ print(state.total) }}</span><div class="hw-stepper-summary">@if (texts.call('getProgressLabel', getProgressLabel, [state.position, state.total]); as text) {<p class="hw-stepper-position">{{ text }}</p>}@if (state.current) {<strong>{{ state.current.label }}</strong>}@if (state.next && texts.own('getNextLabel', getNextLabel, [state.next]); as text) {<p class="hw-stepper-next">{{ text }}</p>}</div></div>}`,
})
export class HwStepProgressComponent<Item extends HwStepItem = HwStepItem> extends HwNamedRoot {
  protected readonly texts = new HwTexts('hw-step-progress');
  @Input({ required: true }) items: readonly Item[] = [];
  /** Value of the current step. */
  @Input() current?: string;
  /** Overrides current. -1 means not started; items.length means complete. */
  @Input() activeIndex?: number;
  /** State text of a complete step and of an upcoming step in the list. */
  @Input() completeLabel = ''; @Input() upcomingLabel = '';
  /** Visible text of the place in the sequence. `position` is 0 before the first step and `total` once all are complete;
   * a string holds them as `{position}` and `{total}`. */
  @Input({ required: true }) getProgressLabel!: string | ((position: number, total: number) => string);
  /** Text for the step after the current one, which a string holds as `{label}`. Not rendered on the last step. */
  @Input() getNextLabel?: string | ((item: Item) => string);
  /** Prints the two numbers inside the decorative ring, for example with the digits of the page; as given without it. */
  @Input() formatValue?: (value: number) => string;
  /** responsive shows the list from 60rem and the radial view below it; radial and list show one view at every width. */
  @Input() display: 'responsive' | 'radial' | 'list' = 'responsive';
  @Input() tone: 'primary' | 'neutral' = 'primary';
  protected get state() { return getStepProgressState(this.items, this.current, this.activeIndex); }
  protected print(value: number): string { return this.formatValue ? this.formatValue(value) : String(value); }
}
