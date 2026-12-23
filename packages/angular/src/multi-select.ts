import { Component, ElementRef, forwardRef, Input, ViewChild } from '@angular/core';
import type { OnChanges } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { filterOptions } from '@hawiyah/core';
import type { Option } from '@hawiyah/core';
import { setConstraintValidity } from './platform';
import { HwTexts } from './text';
import { groupFocus, HwGroupFrameComponent } from './field';
import { HwExpandedValueControl } from './value-control';

@Component({selector: 'hw-multi-select', exportAs: 'hwMultiSelect', standalone: true, imports: [HwGroupFrameComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwMultiSelectComponent), multi: true}], template: `@let field = frame;<fieldset class="hw-field hw-multi-select" [hw-group-frame]="field" [attr.data-hw-readonly]="readOnly ? 'true' : null" [attr.aria-label]="ariaLabel" ${groupFocus}>@if (texts.need('searchLabel', searchLabel); as filterLabel) {<label class="hw-label" [for]="controlId">{{ filterLabel }}</label>}<input #search class="hw-input" type="search" [id]="controlId" [attr.form]="form" [value]="query" [attr.placeholder]="placeholder || null" [disabled]="disabled" [attr.aria-required]="required || null" [attr.aria-describedby]="field.describedBy" [attr.aria-invalid]="field.invalid" (input)="filter($any($event.target).value)" (blur)="touch()"><div class="hw-multi-select-options">@for (option of filtered; track option.value) {<label class="hw-choice"><input class="hw-checkbox" type="checkbox" [value]="option.value" [checked]="selectedValues.includes(option.value)" [disabled]="disabled || option.disabled" [attr.aria-disabled]="readOnly ? 'true' : null" (click)="guardClick($event)" (change)="toggle(option)" (blur)="touch()">{{ option.label }}</label>} @empty {<p class="hw-hint">{{ texts.need('emptyMessage', emptyMessage) }}</p>}</div><span class="hw-sr-only" role="status" aria-live="polite" aria-atomic="true">{{ announce ? texts.call('getResultsMessage', getResultsMessage, [filtered.length]) : '' }}</span>@if (getSelectedMessage) {<p class="hw-multi-select-selected" role="status">{{ texts.own('getSelectedMessage', getSelectedMessage, [selectedValues.length]) }}</p>}@for (selected of selectedValues; track selected) {<input type="hidden" [attr.name]="name || null" [attr.form]="form" [value]="selected" [disabled]="disabled">}</fieldset>`})
export class HwMultiSelectComponent extends HwExpandedValueControl<string[], readonly string[]> implements OnChanges {
  override value: readonly string[] = []; protected emptyValue() { return []; } @Input() options: readonly Option[] = []; @ViewChild('search') private search?: ElementRef<HTMLInputElement>; protected query = '';
  /** Visible label of the filter input; it is not reused as a placeholder. */
  @Input() searchLabel = '';
  /** Optional format hint of the filter input. No attribute is rendered without it. */
  @Input() placeholder = '';
  /** Shown when no option matches the filter. */
  @Input({required: true}) emptyMessage = '';
  /** Optional status text with the number of selected options. The status element is rendered only while this is given. */
  @Input() getSelectedMessage?: string | ((count: number) => string);
  /** Live-region announcement of the number of options that match the filter, after the reader filters. */
  @Input() getResultsMessage?: string | ((count: number) => string);
  /** The results status is empty until the reader filters, and again after a write or a reset. */
  protected announce = false;
  protected filter(query: string) { this.query = query; this.announce = true; }
  // A handler that returns false would cancel every click: the guard returns nothing.
  protected guardClick(event: Event) { if (this.readOnly) event.preventDefault(); }
  /** Custom validity message while a required control has no selection. Required when required is set. */
  @Input() requiredMessage = '';
  protected readonly texts = new HwTexts('hw-multi-select');
  constructor() { super(); this.texts.watch(() => this.validity()); }
  protected get selectedValues() { return this.value.filter(value => this.options.some(option => option.value === value && !option.disabled)); }
  protected get filtered() { return filterOptions(this.options, this.query); }
  protected toggle(option: Option) { if (!option.disabled) { this.update(this.selectedValues.includes(option.value) ? this.selectedValues.filter(value => value !== option.value) : [...this.selectedValues, option.value]); this.validity(); } }
  ngAfterViewInit() { this.validity(); } ngOnChanges() { this.validity(); }
  protected override fieldChanged() { this.validity(); }
  protected override resolveFrame() { return super.resolveFrame({ group: true, texts: this.texts }); }
  private get constrained() { return this.required && !this.disabled && !this.selectedValues.length; }
  /** A violated constraint without a message still blocks submission; it is exposed as invalid only after a failed submission. */
  private validity() { setConstraintValidity(this.search?.nativeElement, this.constrained, this.constrained ? this.texts.need('requiredMessage', this.requiredMessage, 'required is set') : null); if (this.submissionInvalid && this.search?.nativeElement.validity?.valid) this.submissionInvalid = false; }
  override writeValue(value: readonly string[] | null) { super.writeValue(value); this.query = ''; this.announce = false; this.validity(); }
  protected override afterReset() { this.query = ''; this.announce = false; this.validity(); }
  protected override syncDom() {
    if (this.search) this.search.nativeElement.value = '';
    this.hostElement.querySelectorAll<HTMLInputElement>('input[type="checkbox"]').forEach(box => { box.checked = this.selectedValues.includes(box.value); });
  }
  override setDisabledState(value: boolean) { super.setDisabledState(value); this.validity(); }
}
