import { booleanAttribute, Component, forwardRef, Input } from '@angular/core';
import { injectId } from './ids';
import { fieldDescriptionIds, fieldEnd, fieldLabel } from './field-templates';
import { forwardedAriaHost } from './host-attributes';
import { HW_FIELD } from './value-control';
import type { HwFieldContext } from './value-control';

/** Wraps one control with its label, hint and error. A Hawiyah value control declared inside it takes the field's id
 * and is named, described, required and invalid through it; a native control is bound through a template reference. */
@Component({ selector: 'hw-field', exportAs: 'hwField', standalone: true, host: forwardedAriaHost, providers: [{ provide: HW_FIELD, useExisting: forwardRef(() => HwFieldComponent) }], template: `<div class="hw-field">${fieldLabel}<ng-content />${fieldEnd}</div>` })
export class HwFieldComponent implements HwFieldContext {
  @Input() controlId = injectId('hw-field');
  @Input() label = '';
  @Input() hint = '';
  @Input() error = '';
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  @Input({transform: booleanAttribute}) required = false;
  protected get decorationId(): string { return this.controlId; }
  protected get shownError(): string { return this.error; }
  get labelId(): string | null { return this.label ? `${this.controlId}-label` : null; }
  get invalid(): boolean { return Boolean(this.error); }
  get descriptionIds(): string | null { return fieldDescriptionIds(this.ariaDescribedby, this.hint && `${this.controlId}-hint`, this.error && `${this.controlId}-error`); }
}
