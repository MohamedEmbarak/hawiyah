import { afterEveryRender, afterNextRender, booleanAttribute, ChangeDetectorRef, DestroyRef, Directive, EventEmitter, inject, InjectionToken, Input, Output, ElementRef } from '@angular/core';
import type { DoCheck, OnInit } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { observeFormReset, sameValue } from '@hawiyah/core';
import type { FormResetObserver } from '@hawiyah/core';
import { getGroupControl, observeFailedSubmission } from '@hawiyah/core/internal';
import type { FailedSubmissionObserver } from '@hawiyah/core/internal';
import { observeAngularFieldPresence } from './field-presence';
import { injectIsBrowser } from './platform';
import { injectId } from './ids';
import { fieldDescriptionIds } from './field-templates';
import { forwardedAriaHost } from './host-attributes';

/** What an hw-field offers to the Hawiyah value control declared inside it, and to application-written controls. */
export interface HwFieldContext { readonly controlId: string; readonly label: string; readonly labelId: string | null; readonly descriptionIds: string | null; readonly required: boolean; readonly invalid: boolean }
export const HW_FIELD = new InjectionToken<HwFieldContext>('HW_FIELD');

const copy = <T>(value: unknown): T => (Array.isArray(value) ? [...value] : value) as T;

/** Generated ids are the same on the server and after hydration; pass controlId for an application-owned identifier.
 * aria-label, aria-labelledby, aria-describedby and aria-invalid written on the host are inputs: they reach the
 * native control (the fieldset of a group) and are removed from the wrapper element.
 * `Given` is what the application may give where that is wider than what the control reports: a read-only list for a list. */
@Directive({host: forwardedAriaHost})
export abstract class HwValueControl<T extends Given, Given = T> implements ControlValueAccessor, OnInit, DoCheck {
  constructor() {
    observeAngularFieldPresence();
    // No listener on the server: the form is observed after the first render in a browser.
    if (!injectIsBrowser()) return;
    let observer: FormResetObserver | undefined;
    let submission: FailedSubmissionObserver | undefined;
    afterNextRender(() => {
      // First: a reset ends the state here, unless a submission has failed since.
      submission = observeFailedSubmission(this.hostElement, failed => { if (failed !== this.submissionInvalid) { this.submissionInvalid = failed; this.changeDetector.markForCheck(); } });
      observer = observeFormReset(this.hostElement, () => this.resetFromForm());
    });
    // Sees a value or a custom validity that the application or the component wrote without an event.
    afterEveryRender(() => { if (this.submissionInvalid) submission?.refresh(); });
    inject(DestroyRef).onDestroy(() => { observer?.destroy(); submission?.destroy(); });
  }
  protected readonly hostElement: HTMLElement = inject(ElementRef).nativeElement;
  private readonly generatedId = injectId('hw-control');
  private givenId: string | null = null;
  /** The surrounding hw-field of the same template; a control inside another component's view has none. */
  protected readonly field = inject(HW_FIELD, {optional: true, host: true});
  /** The application's id, else the id of the surrounding hw-field, else a generated one. */
  @Input() set controlId(value: string | null | undefined) { this.givenId = value || null; }
  get controlId(): string { return this.givenId ?? this.field?.controlId ?? this.generatedId; }
  @Input() label = '';
  @Input() name = '';
  @Input() hint = '';
  @Input() error = '';
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  @Input({alias: 'aria-invalid', transform: booleanAttribute}) ariaInvalid = false;
  /** Id of the form that owns the control when it is not a descendant of it; written on every native control. */
  @Input() form: string | null = null;
  private ownRequired = false;
  /** Required by itself or through the surrounding hw-field. */
  @Input({transform: booleanAttribute}) set required(value: boolean) { this.ownRequired = value; }
  get required(): boolean { return this.ownRequired || Boolean(this.field?.required); }
  @Input({transform: booleanAttribute}) disabled = false;
  @Input() value!: Given;
  @Output() readonly valueChange = new EventEmitter<T>();
  /** Focus entered the control, and left it. The native events do not bubble to the host. */
  @Output('focused') readonly focusEvents = new EventEmitter<FocusEvent>();
  @Output('blurred') readonly blurEvents = new EventEmitter<FocusEvent>();
  protected readonly changeDetector = inject(ChangeDetectorRef);
  protected onChange: (value: T) => void = () => {};
  protected onTouched: () => void = () => {};
  /** A submission failed on this control (its `invalid` event); cleared once it is valid again or the form resets. */
  protected submissionInvalid = false;
  private formsBound = false;
  private initial!: Given;
  /** Ids of the control's own label, hint and error: inside an hw-field the field's ids belong to the field's elements. */
  protected get decorationId(): string { return this.field ? this.generatedId : this.controlId; }
  protected get labelledBy(): string | null { return this.ariaLabelledby ?? (this.ariaLabel || this.label || !this.field ? null : this.field.labelId); }
  protected get descriptionIds(): string | null { return fieldDescriptionIds(this.ariaDescribedby, this.field?.descriptionIds, this.hint && `${this.decorationId}-hint`, this.partIds, this.shownError && `${this.decorationId}-error`); }
  /** The ids of parts of the component that describe the control, after the hint and before the error. */
  protected get partIds(): string | null { return null; }
  /** The text of the one error element. A component that produces a validation message overrides it. */
  protected get shownError(): string { return this.error; }
  protected get invalid(): true | null { return this.error || this.ariaInvalid || this.field?.invalid || this.submissionInvalid ? true : null; }
  /** Named without the component's own label: by a forwarded attribute or by the surrounding field. */
  protected get named(): boolean { return Boolean(this.ariaLabel || this.ariaLabelledby || this.field?.label); }
  /** The value held after the first inputs is what a native reset restores while no Angular Forms directive is attached. */
  ngOnInit(): void { this.initial = copy(this.value); }
  private fieldState = '';
  // The control reads the surrounding field while it renders, but is checked only when it is marked: a change of the
  // field's id, label, descriptions, required or invalid state marks it. Runs in every pass of the parent view.
  ngDoCheck(): void {
    const field = this.field;
    if (!field) return;
    const state = [field.controlId, field.label, field.labelId, field.descriptionIds, field.required, field.invalid].join('\n');
    if (state !== this.fieldState) { this.fieldState = state; this.changeDetector.markForCheck(); }
  }
  /** The control that `focus()` reaches: the first enabled one, of a radio group the chosen one. */
  protected focusTarget(): HTMLElement | null { return getGroupControl(this.hostElement); }
  /** Moves the focus to the control. A disabled control does not take it, and a list does not open. */
  focus(options?: FocusOptions): void { this.focusTarget()?.focus(options); }
  writeValue(value: Given): void { this.value = value; this.settle(); this.changeDetector.markForCheck(); }
  registerOnChange(fn: (value: T) => void): void { this.onChange = fn; this.formsBound = true; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.disabled = disabled; this.changeDetector.markForCheck(); }
  protected update(value: T): void { if (this.disabled) return; this.value = value; this.onChange(value); this.valueChange.emit(value); this.settle(); }
  protected touch(): void { this.onTouched(); }
  /** After a value change: a failed submission stays exposed until the native controls are valid again. */
  protected settle(): void { if (this.submissionInvalid && Array.from(this.hostElement.querySelectorAll<HTMLInputElement>('input, select, textarea')).every(control => control.validity?.valid !== false)) this.submissionInvalid = false; }
  /** Group controls: focus entered the fieldset from outside, or left it. Moving between two options emits nothing. */
  protected entered(event: FocusEvent): void { if (!(event.currentTarget as Node).contains(event.relatedTarget as Node | null)) this.focusEvents.emit(event); }
  protected left(event: FocusEvent): void { if (!(event.currentTarget as Node).contains(event.relatedTarget as Node | null)) this.blurEvents.emit(event); }
  /** After a native reset: secondary state returns to its initial state (popups, drafts, file lists, visibility). */
  protected afterReset(): void {}
  /** After a native reset: writes the held value to the native controls as properties; the browser has reset them. */
  protected syncDom(): void {}
  /** A native reset is a value change made by the form. With Angular Forms attached the form model owns the value and
   * the component only shows what it holds; otherwise the initial value returns and is reported once when it differs.
   * It does not go through update(): read-only and disabled controls are reset too. */
  private resetFromForm(): void {
    if (!this.formsBound && !sameValue(this.value, this.initial)) { const initial = copy<T>(this.initial); this.value = initial; this.valueChange.emit(initial); }
    this.afterReset(); this.syncDom(); this.changeDetector.markForCheck();
  }
}

/** Null writes from Angular form reset restore each control's empty value. */
@Directive()
export abstract class HwExpandedValueControl<T extends Given, Given = T> extends HwValueControl<T, Given> {
  @Input({transform: booleanAttribute}) readOnly = false;
  protected abstract emptyValue(): T;
  override writeValue(value: Given | null): void { super.writeValue(value ?? this.emptyValue()); }
  protected override update(value: T): void { if (!this.readOnly) super.update(value); }
}
