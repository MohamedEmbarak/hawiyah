import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, ElementRef, forwardRef, Input, TemplateRef, ViewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import type { Option } from '@hawiyah/core';
import { bindTooltipBubble, checkSegmentOptions, hasText, moveGroupFocus, observeReadonlyChoice, toggleOption } from '@hawiyah/core/internal';
import { HwButtonComponent } from './button';
import { choiceClear, HwChoiceAnswer } from './choice-answer';
import { controlAria, fieldEnd, groupFocus } from './field-templates';
import { HwIconComponent } from './icon';
import { injectIsBrowser, setConstraintValidity } from './platform';
import { HwTexts } from './text';

/** The name of a segment, and the reason why it is unavailable. */
const segmentAria = `[attr.aria-label]="itemTemplate && !alone(option) ? option.label : null" [attr.aria-labelledby]="alone(option) ? decorationId + '-' + index + '-name' : null" [attr.aria-describedby]="reasonId(option, index)"`;
const segmentContent = `@if (itemTemplate) {<ng-container [ngTemplateOutlet]="itemTemplate" [ngTemplateOutletContext]="{$implicit: option, index: index}" />} @else {@if (option.icon) {<hw-icon [name]="option.icon" />}@if (!alone(option)) {{{ option.label }}}}@if (alone(option)) {<span class="hw-tooltip" role="tooltip" [id]="decorationId + '-' + index + '-name'" hidden>{{ option.label }}</span>}`;

@Component({selector: 'hw-toggle-group', standalone: true, imports: [HwButtonComponent, HwIconComponent, NgTemplateOutlet], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwToggleGroupComponent), multi: true}], template: `<fieldset #group class="hw-toggle-group" [attr.role]="multiple ? null : 'radiogroup'" [attr.aria-required]="!multiple && required || null" [attr.aria-orientation]="!multiple && orientation === 'vertical' ? 'vertical' : null" [disabled]="disabled" [attr.data-hw-readonly]="readOnly || null" [attr.data-variant]="variant" [attr.data-orientation]="orientation" [attr.data-full-width]="fullWidth || null" ${controlAria} ${groupFocus} (keydown)="moveFocus($event)">@if (label) {<legend class="hw-label" [class.hw-sr-only]="labelHidden" [id]="decorationId + '-legend'">{{ label }}@if (required) {<span class="hw-required-marker" aria-hidden="true"> *</span>}</legend>}@if (multiple) {<input type="hidden" disabled [attr.form]="form">@if (required) {<input #constraint type="checkbox" class="hw-sr-only" tabindex="-1" aria-hidden="true" [attr.form]="form" (focus)="focusOption()">}}<div class="hw-toggle-group-list">@for (option of options; track option.value; let index = $index) {@if (multiple) {<button hwButton variant="secondary" size="md" ${segmentAria} [attr.data-disabled]="disabled || option.disabled || null" [disabled]="disabled || option.disabled" [focusableWhenDisabled]="!disabled && reasonId(option, index) ? true : undefined" [attr.aria-disabled]="readOnly || null" [attr.aria-pressed]="selected(option.value)" (click)="toggle(option)" (blur)="touch()">${segmentContent}</button>} @else {<label [attr.data-selected]="selected(option.value) || null" [attr.data-disabled]="disabled || option.disabled || null"><input type="radio" ${segmentAria} [name]="name || controlId" [attr.form]="form" [value]="option.value" [checked]="selected(option.value)" [readOnly]="readOnly" [disabled]="disabled || option.disabled" [attr.aria-disabled]="readOnly || null" [required]="required" (change)="toggle(option)" (blur)="touch()">${segmentContent}</label>}}</div>@for (option of options; track option.value; let index = $index) {@if (reasonId(option, index); as id) {<p class="hw-option-reason" [id]="id">{{ option.disabledReason }}</p>}}${choiceClear}${fieldEnd}@if (multiple) {@for (selected of submittedValues; track selected) {<input type="hidden" [name]="name" [attr.form]="form" [value]="selected" [disabled]="disabled">}}</fieldset>`})
export class HwToggleGroupComponent<T extends Option = Option> extends HwChoiceAnswer<string | string[], string | readonly string[]> {
  /** Name of the group, rendered as its legend. Required unless aria-label or aria-labelledby names the group. */
  @Input() override label = '';
  protected readonly texts = new HwTexts('hw-toggle-group');
  constructor() { super(); this.texts.watch(() => { this.constrain(); this.checkAnswer(); }); }
  override ngDoCheck() {
    super.ngDoCheck();
    if (!this.named) this.texts.need('label', this.label);
    if (this.multiple && this.clearLabel) this.texts.ignored('clearLabel', 'with multiple');
    checkSegmentOptions('hw-toggle-group', this.options, this.iconOnly && !this.itemTemplate);
  }
  /** Hides the legend visually; it stays the accessible name of the group. For a toolbar whose option texts show the purpose. */
  @Input({transform: booleanAttribute}) labelHidden = false;
  override value: string | readonly string[] = '';
  /** The segments, in the order in which they stand and in which several values are reported. An option may carry fields of
   * its own, which itemTemplate receives. */
  @Input({required: true}) options: readonly T[] = [];
  @Input({transform: booleanAttribute}) multiple = false;
  @Input() variant: 'segmented' | 'outline' = 'segmented';
  /** A segment shows its icon alone, and its label in a bubble while the pointer rests on it or it has the keyboard focus.
   * Every option then needs an icon. */
  @Input({transform: booleanAttribute}) iconOnly = false;
  /** Own content of a segment, without a link or a button in it. The label of the option stays its name. */
  @Input() itemTemplate?: TemplateRef<{$implicit: T; index: number}>;
  /** Equal columns over the whole width of the container. */
  @Input({transform: booleanAttribute}) fullWidth = false;
  /** `vertical` puts the segments under each other. */
  @Input() orientation: 'horizontal' | 'vertical' = 'horizontal';
  protected emptyValue() { return this.multiple ? [] : ''; }
  private get selectedValues(): readonly string[] { const { value } = this; return typeof value === 'string' ? value ? [value] : [] : value ?? []; }
  @ViewChild('group') private group?: ElementRef<HTMLFieldSetElement>;
  private guarded: HTMLInputElement[] = [];
  private guards: ReturnType<typeof observeReadonlyChoice>[] = [];
  private readonly bubbles = new Map<HTMLElement, { destroy(): void }>();
  private readonly browser = injectIsBrowser();
  /** Custom validity message while the group has no option. Required when multiple and required are set; a single choice has
   * the words of the browser without it. */
  @Input() override requiredMessage = '';
  // Toggle buttons take no part in constraint validation: a checkbox carries the constraint of a required multiple group.
  @ViewChild('constraint') private constraint?: ElementRef<HTMLInputElement>;
  private get constrained() { return this.multiple && this.required && !this.disabled && !this.submittedValues.length; }
  private constrain() { setConstraintValidity(this.constraint?.nativeElement, this.constrained, this.constrained ? this.texts.need('requiredMessage', this.requiredMessage, 'multiple and required are set') : null); }
  private validity() { this.constrain(); if (this.multiple && this.submissionInvalid && !this.constrained) this.submissionInvalid = false; }
  protected override get missingText() { return this.multiple ? null : super.missingText; }
  protected override get labelledBy() { return this.multiple && !this.ariaLabelledby && this.label ? null : super.labelledBy; }
  protected get hasAnswer() { return !this.multiple && this.selectedValues.length > 0; }
  /** Whether the segment shows a drawing alone, so that its label stands in a bubble. */
  protected alone(option: T) { return this.iconOnly && Boolean(this.itemTemplate || option.icon); }
  protected reasonId(option: T, index: number) { return option.disabled && hasText(option.disabledReason) ? `${this.decorationId}-${index}-reason` : null; }
  protected focusOption() { this.group?.nativeElement.querySelector<HTMLElement>('button:not(:disabled)')?.focus(); }
  protected moveFocus(event: KeyboardEvent) { if (this.multiple) moveGroupFocus(event, Array.from((event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.hw-toggle-group-list > button'))); }
  ngOnChanges() { this.validity(); }
  override writeValue(value: string | readonly string[] | null) { super.writeValue(value); this.validity(); }
  override setDisabledState(value: boolean) { super.setDisabledState(value); this.validity(); }
  protected override afterReset() { this.validity(); }
  ngAfterViewChecked() {
    if (!this.browser) return;
    this.constrain();
    const inputs = Array.from(this.group?.nativeElement.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? []);
    if (inputs.length !== this.guarded.length || inputs.some((input, index) => input !== this.guarded[index])) { this.guards.forEach(guard => guard.destroy()); this.guarded = inputs; this.guards = inputs.map(observeReadonlyChoice); }
    else this.guards.forEach(guard => guard.refresh());
    const shown = new Set(this.group?.nativeElement.querySelectorAll<HTMLElement>('.hw-toggle-group-list > * > .hw-tooltip'));
    for (const [bubble, binding] of this.bubbles) if (!shown.has(bubble)) { binding.destroy(); this.bubbles.delete(bubble); }
    for (const bubble of shown) if (!this.bubbles.has(bubble)) this.bubbles.set(bubble, bindTooltipBubble(bubble));
  }
  ngOnDestroy() { this.guards.forEach(guard => guard.destroy()); this.bubbles.forEach(binding => binding.destroy()); }
  // The empty value of a multiple group is [] and never '': a reset then reports an array, and an untouched group reports nothing.
  override ngOnInit() { if (this.multiple && !Array.isArray(this.value)) this.value = this.selectedValues; super.ngOnInit(); }
  protected override syncDom() { this.group?.nativeElement.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach(radio => { radio.checked = this.selected(radio.value); }); }
  protected get submittedValues() { return this.selectedValues.filter(value => this.options.some(option => option.value === value && !option.disabled)); }
  protected selected(value: string) { return this.selectedValues.includes(value); }
  protected toggle(option: T) { if (option.disabled) return; this.update(this.multiple ? toggleOption(this.options, this.selectedValues, option.value, !this.selected(option.value)) : option.value); this.validity(); }
}
