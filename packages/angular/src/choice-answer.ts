import { afterEveryRender, afterNextRender, DestroyRef, Directive, inject, Input } from '@angular/core';
import { announce } from '@hawiyah/core';
import { observeRequiredMessage, prepareAnnouncer } from '@hawiyah/core/internal';
import { injectIsBrowser } from './platform';
import type { HwTexts } from './text';
import { HwExpandedValueControl } from './value-control';

/** The button that takes the answer back. It stands after the options, before the hint and the error, and needs
 * HwButtonComponent in the imports. */
export const choiceClear = `@if (clearText; as text) {<button hwButton class="hw-choice-clear" variant="link" size="sm" [attr.aria-describedby]="labelledBy" (click)="clearAnswer()">{{ text }}</button>}`;

/** What a group of radio buttons offers for an answer that is not there, or not any more. Internal: not exported from
 * public-api.ts, a consumer sees its inputs through hw-toggle-group and hw-rating. */
@Directive()
export abstract class HwChoiceAnswer<T extends Given, Given = T> extends HwExpandedValueControl<T, Given> {
  /** The text of a button that takes the answer back, such as "Clear answer": a native radio button cannot be unchecked. It
   * shows while there is an answer and the group is neither required, disabled nor read-only. */
  @Input() clearLabel = '';
  /** What a screen reader hears after that, such as "Answer cleared". Without it nothing is said. */
  @Input() clearedMessage = '';
  /** What the browser says when a required answer is missing, in place of its own words. */
  @Input() requiredMessage = '';
  protected abstract readonly texts: HwTexts;
  protected abstract readonly hasAnswer: boolean;
  private missing?: ReturnType<typeof observeRequiredMessage>;
  constructor() {
    super();
    if (!injectIsBrowser()) return;
    afterNextRender(() => {
      if (this.texts.own('clearLabel', this.clearLabel) && this.texts.own('clearedMessage', this.clearedMessage)) prepareAnnouncer();
      this.missing = observeRequiredMessage(this.hostElement.getElementsByTagName('input'), () => this.missingText);
    });
    // Before the check of a failed submission in the base class, which reads the validity.
    afterEveryRender({ write: () => this.checkAnswer() });
    inject(DestroyRef).onDestroy(() => this.missing?.destroy());
  }
  protected get missingText(): string | null { return this.texts.shared('requiredMessage', this.requiredMessage); }
  protected checkAnswer(): void { this.missing?.refresh(); }
  /** The legend names the group by its id: how a browser treats the legend of another role than "group" is its own matter. */
  protected override get labelledBy(): string | null { return super.labelledBy ?? (this.ariaLabel || !this.label ? null : `${this.decorationId}-legend`); }
  protected get clearText(): string | null {
    const text = this.texts.own('clearLabel', this.clearLabel);
    if (text && this.required) this.texts.ignored('clearLabel', 'while required is set');
    return this.hasAnswer && !this.required && !this.disabled && !this.readOnly ? text : null;
  }
  protected clearAnswer(): void {
    // The button goes with the answer, so the focus moves first.
    this.hostElement.querySelector<HTMLInputElement>('input[type="radio"]:not(:disabled)')?.focus();
    this.update(this.emptyValue());
    const said = this.texts.own('clearedMessage', this.clearedMessage); if (said) announce(said);
  }
}
