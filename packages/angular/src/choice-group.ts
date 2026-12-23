import { booleanAttribute, Directive, Input } from '@angular/core';
import { sameValue, type Option, type Orientation } from '@hawiyah/core';
import { controlAria, fieldEnd, groupFocus } from './field-templates';
import { HwValueControl } from './value-control';
import { injectIsBrowser } from './platform';
import type { HwTexts } from './text';

/** The one template of hw-radio-group and hw-checkbox-group. Internal: not exported from public-api.ts.
 * A checkbox carries no `required`, which would ask for each of them, and no generated name. */
export function choiceGroupTemplate(type: 'radio' | 'checkbox'): string {
  return `<fieldset class="hw-field hw-${type}-group" [id]="controlId" [attr.data-orientation]="orientation" [disabled]="disabled" ${controlAria} ${groupFocus}>@if (label) {<legend class="hw-label" [class.hw-sr-only]="labelHidden">{{ label }}@if (required) {<span class="hw-required-marker" aria-hidden="true"> *</span>}</legend>}<div class="hw-choice-list">@for (option of options; track option.value; let i = $index) {<label class="hw-choice" [for]="controlId + '-' + i"><input class="hw-${type}" type="${type}" [id]="controlId + '-' + i" ${type === 'radio' ? '[name]="name || controlId" [required]="required"' : '[attr.name]="name || null"'} [attr.form]="form" [value]="option.value" [checked]="selected(option.value)" [disabled]="disabled || (option.disabled ?? false)" [readOnly]="readOnly" [attr.aria-disabled]="readOnly || null" [attr.aria-labelledby]="option.description ? controlId + '-' + i + '-label' : null" [attr.aria-describedby]="option.description ? controlId + '-' + i + '-description' : null" (change)="!readOnly && choose(option.value, $any($event.target).checked)" (blur)="touch()">@if (option.description) {<span [id]="controlId + '-' + i + '-label'">{{ option.label }}</span><span class="hw-choice-description" [id]="controlId + '-' + i + '-description'">{{ option.description }}</span>} @else {{{ option.label }}}</label>}</div>${fieldEnd}</fieldset>`;
}

/** What both groups share. Internal too: a consumer sees its inputs through the two components. */
@Directive()
export abstract class HwChoiceGroup<T extends Given, Given = T> extends HwValueControl<T, Given> {
  /** `description` is shown under the label of an option and describes its input. */
  @Input() options: readonly Option[] = [];
  @Input({transform: booleanAttribute}) readOnly = false;
  /** Hides the legend visually; it stays the accessible name of the group. */
  @Input({transform: booleanAttribute}) labelHidden = false;
  @Input() orientation: Orientation = 'vertical';
  protected readonly browser = injectIsBrowser();
  protected abstract readonly texts: HwTexts;
  /** Whether `required` was unmet when the submission failed. */
  private unmet = false;
  protected abstract selected(value: string): boolean;
  protected abstract choose(value: string, checked: boolean): void;
  /** Whether the held value meets `required`, whatever the inputs still show. */
  protected abstract get satisfied(): boolean;
  // A value written by the application reaches the inputs only with the render that shows the invalid state.
  override ngDoCheck(): void {
    super.ngDoCheck();
    if (!this.named) this.texts.need('label', this.label);
    if (!this.submissionInvalid) this.unmet = !this.satisfied; else if (this.unmet && this.satisfied) this.submissionInvalid = false;
  }
  /** The reader's choice. A form model that answers with its old value changes no binding, so the inputs are written back. */
  protected pick(next: T): void { this.update(next); if (!sameValue(this.value, next)) this.syncDom(); }
  protected inputs(): HTMLInputElement[] { return Array.from(this.hostElement.querySelectorAll<HTMLInputElement>('.hw-choice-list input')); }
  protected override syncDom(): void { for (const input of this.inputs()) input.checked = this.selected(input.value); }
}
