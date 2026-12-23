import { booleanAttribute, Component, forwardRef, Input, ViewChild, ElementRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { controlAria, controlFocus, fieldEnd, fieldLabel } from './field-templates';
import { HwValueControl } from './value-control';

@Component({ selector: 'hw-textarea', exportAs: 'hwTextarea', standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwTextareaComponent), multi: true }],
  template: `<div class="hw-field">${fieldLabel}<textarea #control class="hw-textarea" [attr.data-size]="size" [attr.data-variant]="variant" [id]="controlId" [name]="name" [attr.form]="form" [value]="value || ''" [disabled]="disabled" [required]="required" [readOnly]="readOnly" [attr.rows]="rows" [attr.placeholder]="placeholder || null" [attr.maxlength]="maxLength" ${controlAria} (input)="update($any($event.target).value)" ${controlFocus}></textarea>${fieldEnd}</div>` })
export class HwTextareaComponent extends HwValueControl<string> {
  override value = '';
  @ViewChild('control') private control?: ElementRef<HTMLTextAreaElement>;
  protected override syncDom(): void { if (this.control) this.control.nativeElement.value = this.value || ''; }
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() variant: 'outline' | 'filled' = 'outline';
  /** Optional and without a default: the height comes from the stylesheet. */
  @Input() rows: number | null = null;
  @Input() placeholder = '';
  @Input() maxLength: number | null = null;
  @Input({transform: booleanAttribute}) readOnly = false;
}
