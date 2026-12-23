import { Component, Input, inject } from '@angular/core';
import { HW_TEXT_OWNER, HwTexts } from './text';
import { HwNamedRoot } from './root-name';

/** `value` keys the step; `current` of the stepper names the current step by it. */
export interface HwStepItem { value: string; label: string; description?: string; status?: 'complete' | 'current' | 'upcoming' }
@Component({ selector: 'hw-stepper', exportAs: 'hwStepper', standalone: true, template: `<ol class="hw-stepper" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">@for (step of items; track step.value; let i = $index) {<li class="hw-step" [attr.aria-current]="state(i) === 'current' ? 'step' : null" [attr.data-state]="state(i)"><span>{{ step.label }}</span>@if (stateText(i); as text) {<span class="hw-sr-only" data-hw-step-status>{{ text }}</span>}@if (step.description) {<p class="hw-hint">{{ step.description }}</p>}</li>}</ol>` })
export class HwStepperComponent<Item extends HwStepItem = HwStepItem> extends HwNamedRoot {
  protected readonly texts = new HwTexts(inject(HW_TEXT_OWNER, { optional: true }) ?? 'hw-stepper');
  @Input() items: readonly Item[] = [];
  /** Value of the current step. This is a progress indicator, not navigation. Without it and without activeIndex no step is current. */
  @Input() current?: string;
  /** Overrides current. -1 means not started; items.length means complete. */
  @Input() activeIndex?: number;
  /** State text of a complete step and of an upcoming step, for readers who do not see the check mark and the colour. */
  @Input() completeLabel = ''; @Input() upcomingLabel = '';
  protected state(index: number): 'complete' | 'current' | 'upcoming' {
    const requested = this.activeIndex ?? this.items.findIndex(item => item.value === this.current);
    const active = Number.isInteger(requested) && requested >= -1 && requested <= this.items.length ? requested : -1;
    return this.items[index]?.status ?? (index === active ? 'current' : index < active ? 'complete' : 'upcoming');
  }
  /** The current step is exposed by aria-current; the other two states by their text. */
  protected stateText(index: number): string | null { const state = this.state(index); return state === 'complete' ? this.texts.need('completeLabel', this.completeLabel) : state === 'upcoming' ? this.texts.need('upcomingLabel', this.upcomingLabel) : null; }
}
