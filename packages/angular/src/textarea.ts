import { Component, forwardRef, Input, ViewChild, ElementRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { controlAria, controlFocus, HwFieldFrameComponent } from './field';
import { HwEditableControl } from './value-control';

@Component({ selector: 'hw-textarea', exportAs: 'hwTextarea', standalone: true, imports: [HwFieldFrameComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwTextareaComponent), multi: true }],
  template: `@let field = frame;<div class="hw-field" [hw-field-frame]="field"><textarea #control class="hw-textarea" [attr.data-size]="field.size" [attr.data-variant]="field.variant" [id]="controlId" [attr.name]="name || null" [attr.form]="form" [value]="value || ''" [disabled]="disabled" [required]="required" [readOnly]="readOnly" [attr.rows]="rows" [attr.placeholder]="placeholder || null" [attr.maxlength]="maxLength" ${controlAria} (input)="update($any($event.target).value)" ${controlFocus}></textarea></div>` })
export class HwTextareaComponent extends HwEditableControl<string> {
  override value = '';
  @ViewChild('control') private control?: ElementRef<HTMLTextAreaElement>;
  protected override syncDom(): void { if (this.control) this.control.nativeElement.value = this.value || ''; }
  @Input() override size?: 'sm' | 'md' | 'lg';
  @Input() override variant?: 'outline' | 'filled' | 'filled-darker';
  /** Optional and without a default: the height comes from the stylesheet. */
  @Input() rows: number | null = null;
  @Input() placeholder = '';
  @Input() maxLength: number | null = null;
}
