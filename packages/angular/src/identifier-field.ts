import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, forwardRef, Input, ViewChild, type AfterViewChecked, type OnChanges, type SimpleChanges } from '@angular/core';
import { NG_VALIDATORS, NG_VALUE_ACCESSOR, type AbstractControl, type ValidationErrors, type Validator } from '@angular/forms';
import { formatIdentifier, getIdentifierViolation, normalizeIdentifier, type IconName, type IdentifierFormat, type IdentifierViolation } from '@hawiyah/core';
import { getIdentifierInputMode, observeFieldFocus, reportViolation, resolveIdentifierFormat, rewriteInputText } from '@hawiyah/core/internal';
import { HwExpandedValueControl } from './value-control';
import { controlAria, controlFocus, HwFieldFrameComponent } from './field';
import { HwIconComponent } from './icon';
import { inputBox, needsBox } from './input-box';
import { observeHost, setConstraintValidity } from './platform';
import { HwTexts } from './text';

export type { IdentifierFormat, IdentifierFormatRule } from '@hawiyah/core';
/** An identity, registration or account number of a known format. The value is the canonical identifier: Latin digits,
 * upper-case letters, no separators. It can be incomplete or invalid; as a validator it then reports `identifier`. */
@Component({
  selector: 'hw-identifier-field', exportAs: 'hwIdentifierField', standalone: true, imports: [HwFieldFrameComponent, HwIconComponent, NgTemplateOutlet],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwIdentifierFieldComponent), multi: true }, { provide: NG_VALIDATORS, useExisting: forwardRef(() => HwIdentifierFieldComponent), multi: true }],
  template: `@let field = frame;<div class="hw-field" [hw-field-frame]="field">
    ${inputBox(`<input #input class="hw-input hw-identifier-field" [attr.data-size]="field.size" [attr.data-variant]="field.variant" type="text" dir="ltr" spellcheck="false" [id]="controlId" [attr.inputmode]="mode" [attr.autocapitalize]="mode === 'text' ? 'characters' : 'off'" [attr.name]="grouped ? null : name || null" [attr.form]="form" [value]="shown" [disabled]="disabled" [readOnly]="readOnly" [required]="required" [attr.placeholder]="placeholder || null" [attr.autocomplete]="autocomplete || null"
      ${controlAria}
      (input)="type($any($event.target))" ${controlFocus} (compositionstart)="composing = true" (compositionend)="composing = false; type($any($event.target))">`)}
    @if (grouped && name) {<input type="hidden" [name]="name" [attr.form]="form" [disabled]="disabled" [value]="current">}
  </div>`,
})
export class HwIdentifierFieldComponent extends HwExpandedValueControl<string> implements OnChanges, AfterViewChecked, Validator {
  override value = '';
  protected emptyValue(): string { return ''; }
  /** Field label. Required unless aria-label, aria-labelledby or a surrounding hw-field names the input. */
  @Input() override label = '';
  /** The name of a packaged format ('iban', 'national-id', 'residency' or 'commercial-registration'), or a rule with length, prefix, characters, groups and check.
   * It checks how the value is written, never that it was issued. */
  @Input({ required: true }) format!: IdentifierFormat;
  /** Shown once focus left the field with a value that does not have the format, or after a failed submission. */
  @Input({ required: true }) invalidMessage = '';
  @Input() placeholder = '';
  @Input() autocomplete = '';
  @Input() override size?: 'sm' | 'md' | 'lg';
  @Input() override variant?: 'outline' | 'filled' | 'filled-darker';
  /** An icon at the start of the field, beside its text: a packaged one, or a name of the application for which a CSS rule
   * sets `--hw-icon-image`. It is decoration, because the label says what the field is for. An action or a unit stands in
   * hw-input-group. */
  @Input() icon?: IconName;
  /** An icon at the end of the field. */
  @Input() iconEnd?: IconName;
  protected boxed = false;
  @ViewChild('input') private input?: ElementRef<HTMLInputElement>;
  protected readonly texts = new HwTexts('hw-identifier-field');
  protected composing = false;
  private draft?: string;
  private typed?: string;
  private editing = false;
  private committed = false;
  private validatorChanged: () => void = () => {};

  constructor() {
    super();
    observeHost(host => observeFieldFocus(host, {
      enter: () => {
        if (this.readOnly) return;
        if (this.input && !this.composing) rewriteInputText(this.input.nativeElement, this.normalize);
        this.editing = true; this.changeDetector.markForCheck();
      },
      leave: () => { this.editing = false; if (!this.readOnly) this.committed = this.violation !== ''; this.changeDetector.markForCheck(); },
    }));
  }
  override ngDoCheck(): void {
    super.ngDoCheck();
    // Before the view is rendered: settled after it, a value that the application corrected would keep aria-invalid.
    if (this.submissionInvalid) this.settle();
  }
  private readonly normalize = (typed: string): string => normalizeIdentifier(typed, this.format);
  protected get current(): string { return this.normalize(this.value ?? ''); }
  protected get mode(): 'numeric' | 'text' { return getIdentifierInputMode(this.format); }
  protected get grouped(): boolean { return Boolean(resolveIdentifierFormat(this.format).groups?.length); }
  /** Follows from texts alone, so a format object written inline in the template changes nothing. */
  protected get shown(): string { const { current, draft } = this; return draft !== undefined && this.normalize(draft) === current ? draft : this.editing ? current : formatIdentifier(current, this.format); }
  private get violation(): IdentifierViolation { return getIdentifierViolation(this.current, this.format); }
  private get reported(): boolean { return (this.committed || this.submissionInvalid) && this.violation !== ''; }
  protected override resolveFrame() {
    const frame = super.resolveFrame({ texts: this.texts });
    return this.reported ? reportViolation(frame, this.texts.need('invalidMessage', this.invalidMessage) ?? undefined) : frame;
  }

  protected type(input: HTMLInputElement): void {
    // A composed text is rewritten when its composition ends, so that the input method keeps its place.
    if (this.composing) this.draft = input.value; else { rewriteInputText(input, this.normalize); this.draft = undefined; }
    // A browser fills the field without focus: then the value is shown in groups at once.
    this.editing = (input.getRootNode() as Document | ShadowRoot).activeElement === input;
    const next = this.typed = this.normalize(input.value);
    if (!getIdentifierViolation(next, this.format)) this.committed = false;
    if (next !== this.current) this.update(next);
    if (input.value !== this.shown) input.value = this.shown;
    // Enter can follow before Angular renders, as from a barcode scanner: a form reads the number in the hidden input.
    this.changeDetector.detectChanges();
  }
  ngOnChanges(changes: SimpleChanges): void {
    this.boxed ||= needsBox(changes);
    if (changes['value']) {
      // Held canonical, so that a form reset restores, compares and reports the canonical value.
      this.value = this.current;
      // The reader did not commit a value that the application gives.
      if (this.value !== this.typed) { this.typed = this.value; this.committed = false; }
    }
    this.validatorChanged();
  }
  protected override fieldChanged(): void { this.validatorChanged(); }
  // The rule only: the base class ends a failed submission after the render, and asks for the render that shows it.
  ngAfterViewChecked(): void { this.constrain(); }
  protected override settle(): void {
    this.constrain();
    // The input can still show the value before this one, so only a custom validity of the application is read from it.
    // `required` has no effect on an input that cannot be edited.
    const valid = this.violation === '' && !this.input?.nativeElement.validity?.customError;
    if (valid && (this.current || !this.required || this.readOnly || this.disabled)) this.submissionInvalid = false;
  }
  private constrain(): void {
    const { violation } = this;
    setConstraintValidity(this.input?.nativeElement, violation !== '', violation && this.texts.need('invalidMessage', this.invalidMessage));
  }
  override writeValue(value: string | null): void { this.draft = undefined; this.committed = false; super.writeValue(value); }
  protected override afterReset(): void { this.draft = undefined; this.committed = false; }
  protected override syncDom(): void { if (this.input) this.input.nativeElement.value = this.shown; }

  validate(control: AbstractControl): ValidationErrors | null {
    if (this.disabled || control.disabled || this.readOnly) return null;
    if (this.required && !this.current) return { required: true };
    const { violation } = this;
    return violation ? { identifier: { violation, actual: this.current } } : null;
  }
  registerOnValidatorChange(fn: () => void): void { this.validatorChanged = fn; }
}
