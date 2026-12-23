import { NgTemplateOutlet } from '@angular/common';
import { Component, forwardRef, Input, ViewChild, ElementRef, type OnChanges, type SimpleChanges } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import type { IconName } from '@hawiyah/core';
import { HwIconComponent } from './icon';
import { inputBox, needsBox } from './input-box';
import { InputValueSync } from './input-value';
import { controlAria, controlFocus, HwFieldFrameComponent } from './field';
import { HwEditableControl } from './value-control';

@Component({ selector: 'hw-text-field', exportAs: 'hwTextField', standalone: true, imports: [HwFieldFrameComponent, HwIconComponent, NgTemplateOutlet],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwTextFieldComponent), multi: true }],
  template: `@let field = frame;<div class="hw-field" [hw-field-frame]="field">${inputBox(`<input #input class="hw-input" [attr.data-size]="field.size" [attr.data-variant]="field.variant" [id]="controlId" [attr.type]="type === 'text' ? null : type" [attr.name]="name || null" [attr.form]="form" [disabled]="disabled" [required]="required" [readOnly]="readOnly" [attr.placeholder]="placeholder || null" [attr.autocomplete]="autocomplete || null" [attr.inputmode]="inputmode || null" [attr.min]="min" [attr.max]="max" [attr.step]="step" [attr.minlength]="minLength" [attr.maxlength]="maxLength" [attr.pattern]="pattern" ${controlAria} (input)="typed($any($event.target).value)" ${controlFocus}>`)}</div>` })
export class HwTextFieldComponent extends HwEditableControl<string> implements OnChanges {
  override value = '';
  @ViewChild('input') private input?: ElementRef<HTMLInputElement>;
  // The value is written after each render instead of bound in the template, so that
  // text being typed into a number or date input is never replaced.
  private readonly shown = new InputValueSync();
  protected typed(value: string): void { this.shown.typed(value); this.update(value); }
  ngOnChanges(changes: SimpleChanges): void { this.boxed ||= needsBox(changes); }
  ngAfterViewChecked(): void { this.shown.apply(this.input?.nativeElement, this.value || ''); }
  override writeValue(value: string): void { super.writeValue(value); this.shown.force(); }
  protected override syncDom(): void { this.shown.force(); this.shown.apply(this.input?.nativeElement, this.value || ''); }
  @Input() override size?: 'sm' | 'md' | 'lg';
  @Input() override variant?: 'outline' | 'filled' | 'filled-darker';
  /** An icon at the start of the field, beside its text: a packaged one, or a name of the application for which a CSS rule
   * sets `--hw-icon-image`. It is decoration, because the label says what the field is for. An action or a unit stands in
   * hw-input-group. */
  @Input() icon?: IconName;
  /** An icon at the end of the field. */
  @Input() iconEnd?: IconName;
  protected boxed = false;
  @Input() type: 'text' | 'email' | 'password' | 'tel' | 'url' | 'search' | 'date' | 'datetime-local' | 'month' | 'week' | 'time' | 'number' | 'color' | 'range' = 'text';
  @Input() placeholder = '';
  /** The native token, such as 'name' or 'email'. No attribute is written without it. */
  @Input() autocomplete = '';
  @Input() inputmode = '';
  @Input() min: string | number | null = null;
  @Input() max: string | number | null = null;
  @Input() step: string | number | null = null;
  @Input() minLength: number | null = null;
  @Input() maxLength: number | null = null;
  @Input() pattern: string | null = null;
}
