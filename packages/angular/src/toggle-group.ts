import { booleanAttribute, Component, ElementRef, forwardRef, Input, ViewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import type { Option } from '@hawiyah/core';
import { observeReadonlyChoice } from '@hawiyah/core/internal';
import { HwExpandedValueControl } from './value-control';
import { groupFocus, HwGroupFrameComponent } from './field';
import { injectIsBrowser, setConstraintValidity } from './platform';
import { HwTexts } from './text';

@Component({selector: 'hw-toggle-group', exportAs: 'hwToggleGroup', standalone: true, imports: [HwGroupFrameComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwToggleGroupComponent), multi: true}], template: `@let field = frame;<fieldset #group class="hw-toggle-group" [hw-group-frame]="field" [labelHidden]="labelHidden" [attr.id]="field.givenId" [attr.data-hw-readonly]="readOnly || null" [attr.data-variant]="variant" [attr.aria-label]="ariaLabel" ${groupFocus}>@if (multiple) {<input type="hidden" disabled [attr.form]="form">@if (required) {<input #constraint type="checkbox" class="hw-sr-only" tabindex="-1" aria-hidden="true" [attr.form]="form" (focus)="focusOption()">}}@for (option of options; track option.value) {@if (multiple) {<button type="button" class="hw-button" data-variant="secondary" data-size="md" [disabled]="disabled || option.disabled" [attr.aria-disabled]="readOnly || null" [attr.aria-pressed]="selected(option.value)" (click)="toggle(option)" (blur)="touch()">{{ option.label }}</button>} @else {<label><input type="radio" [name]="name || controlId" [attr.form]="form" [value]="option.value" [checked]="selected(option.value)" [readOnly]="readOnly" [disabled]="disabled || option.disabled" [attr.aria-disabled]="readOnly || null" [required]="required" (change)="toggle(option)" (blur)="touch()">{{ option.label }}</label>}}<ng-container ngProjectAs="[hwGroupEnd]">@if (multiple) {@for (selected of submittedValues; track selected) {<input type="hidden" [attr.name]="name || null" [attr.form]="form" [value]="selected" [disabled]="disabled">}}</ng-container></fieldset>`})
export class HwToggleGroupComponent extends HwExpandedValueControl<string | string[], string | readonly string[]> {
  /** Name of the group, rendered as its legend. Required unless aria-label or aria-labelledby names the group. */ @Input() override label = ''; protected readonly texts = new HwTexts('hw-toggle-group');
  constructor() { super(); this.texts.watch(() => this.constrain()); }
  protected override resolveFrame() { return super.resolveFrame({ group: true, texts: this.texts }); }
  /** Hides the legend visually; it stays the accessible name of the group. For a toolbar whose option texts show the purpose. */ @Input({transform: booleanAttribute}) labelHidden = false;
  override value: string | readonly string[] = ''; @Input({required: true}) options: readonly Option[] = []; @Input({transform: booleanAttribute}) multiple = false; @Input() override variant: 'segmented' | 'outline' = 'segmented'; protected emptyValue() { return this.multiple ? [] : ''; }
  private get selectedValues(): readonly string[] { const { value } = this; return typeof value === 'string' ? value ? [value] : [] : value ?? []; }
  @ViewChild('group', {read: ElementRef}) private group?: ElementRef<HTMLFieldSetElement>;
  private guarded: HTMLInputElement[]=[]; private guards: ReturnType<typeof observeReadonlyChoice>[]=[];
  private readonly browser = injectIsBrowser();
  /** Custom validity message while a required multiple group has no option. Required when multiple and required are set. */
  @Input() requiredMessage = '';
  // Toggle buttons take no part in constraint validation: a checkbox carries the constraint of a required multiple group.
  @ViewChild('constraint') private constraint?: ElementRef<HTMLInputElement>;
  private get constrained() { return this.multiple && this.required && !this.disabled && !this.submittedValues.length; }
  private constrain() { setConstraintValidity(this.constraint?.nativeElement, this.constrained, this.constrained ? this.texts.need('requiredMessage', this.requiredMessage, 'multiple and required are set') : null); }
  private validity() { this.constrain(); if (this.multiple && this.submissionInvalid && !this.constrained) this.submissionInvalid = false; }
  protected focusOption() { this.group?.nativeElement.querySelector<HTMLElement>('button:not(:disabled)')?.focus(); }
  ngOnChanges() { this.validity(); }
  protected override fieldChanged() { this.validity(); }
  override writeValue(value: string | readonly string[] | null) { super.writeValue(value); this.validity(); }
  override setDisabledState(value: boolean) { super.setDisabledState(value); this.validity(); }
  protected override afterReset() { this.validity(); }
  ngAfterViewChecked() { if (!this.browser) return; this.constrain(); const inputs=Array.from(this.group?.nativeElement.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? []); if(inputs.length!==this.guarded.length || inputs.some((input,index)=>input!==this.guarded[index])) {this.guards.forEach(guard=>guard.destroy());this.guarded=inputs;this.guards=inputs.map(observeReadonlyChoice);} else this.guards.forEach(guard=>guard.refresh()); }
  ngOnDestroy(){this.guards.forEach(guard=>guard.destroy());}
  // The empty value of a multiple group is [] and never '': a reset then reports an array, and an untouched group reports nothing.
  override ngOnInit() { if (this.multiple && !Array.isArray(this.value)) this.value = this.selectedValues; super.ngOnInit(); }
  protected override syncDom() { this.group?.nativeElement.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(radio => { radio.checked = this.selected(radio.value); }); }
  protected get submittedValues(){return this.selectedValues.filter(value=>this.options.some(option=>option.value===value && !option.disabled));}
  protected selected(value: string) { return this.selectedValues.includes(value); }
  protected toggle(option: Option) { if (option.disabled) return; this.update(this.multiple ? this.selected(option.value) ? this.selectedValues.filter(value => value !== option.value) : [...this.selectedValues, option.value] : option.value); this.validity(); }
}
