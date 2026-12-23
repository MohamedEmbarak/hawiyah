import { booleanAttribute, Component, ElementRef, EventEmitter, forwardRef, Input, Output, ViewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import type { IconName } from '@hawiyah/core';
import { isDisabled } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { inputIcon } from './input-box';
import { HwTexts } from './text';
import { controlAria, controlFocus, HwFieldFrameComponent } from './field';
import { HwExpandedValueControl } from './value-control';

@Component({selector: 'hw-password-field', exportAs: 'hwPasswordField', standalone: true, imports: [HwFieldFrameComponent, HwIconComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwPasswordFieldComponent), multi: true}], template: `@let field = frame;<div class="hw-field hw-password-field" [hw-field-frame]="field"><div class="hw-password-control">${inputIcon('icon', 'start')}<input #passwordInput class="hw-input" [attr.data-size]="field.size" [attr.data-variant]="field.variant" [id]="controlId" [type]="visible ? 'text' : 'password'" [value]="value" [attr.name]="name || null" [attr.form]="form" [disabled]="disabled" [readOnly]="readOnly" [required]="required" [attr.autocomplete]="autocomplete || null" [attr.placeholder]="placeholder || null" ${controlAria} (input)="update($any($event.target).value)" ${controlFocus}><button type="button" class="hw-button hw-password-toggle" data-variant="ghost" [attr.data-size]="field.size" [attr.data-toggle-variant]="toggleVariant" [disabled]="disabled" [attr.aria-label]="toggleLabel" [attr.aria-pressed]="visible" [attr.aria-controls]="controlId" (click)="toggle()">@if (toggleVariant === 'text') { {{ toggleLabel }} } @else {<span class="hw-password-icon" aria-hidden="true"></span>}</button></div></div>`})
export class HwPasswordFieldComponent extends HwExpandedValueControl<string> {
  override value = ''; protected emptyValue() { return ''; }
  @Input() override size?: 'sm' | 'md' | 'lg'; @Input() override variant?: 'outline' | 'filled' | 'filled-darker';
  /** `current-password` or `new-password`: the application knows which one the field asks for. Written only when given. */
  @Input() autocomplete = ''; @Input() placeholder = ''; @Input() toggleVariant: 'icon' | 'text' = 'icon';
  /** An icon at the start of the field, as `icon` of hw-text-field. The end holds the toggle. */
  @Input() icon?: IconName;
  /** Name (and, with toggleVariant="text", visible text) of the toggle while the value is hidden, and while it is shown. */
  @Input() showLabel = ''; @Input() hideLabel = '';
  protected readonly texts = new HwTexts('hw-password-field');
  protected get toggleLabel(): string | null { return this.visible ? this.texts.need('hideLabel', this.hideLabel) : this.texts.need('showLabel', this.showLabel); }
  @ViewChild('passwordInput') private input?: ElementRef<HTMLInputElement>;
  /** Whether the value is shown as text. A value written once is the initial state; the component then updates it, so [(visible)] works. */
  @Input({transform: booleanAttribute}) visible = false;
  /** The toggle changed the visibility, or a native reset hid a visible value. Not emitted when the application changes `visible`. */
  @Output() readonly visibleChange = new EventEmitter<boolean>();
  protected toggle() { if (this.input && !isDisabled(this.input.nativeElement)) this.setVisible(!this.visible); }
  private setVisible(next: boolean) { if (next === this.visible) return; this.visible = next; this.visibleChange.emit(next); this.changeDetector.markForCheck(); }
  // A native reset always hides the value; a value written by Angular Forms does not change visibility.
  protected override afterReset() { this.setVisible(false); }
  protected override syncDom() { if (this.input) this.input.nativeElement.value = this.value; }
}
