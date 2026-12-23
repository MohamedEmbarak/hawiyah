import { afterEveryRender, afterNextRender, booleanAttribute, DestroyRef, Directive, EventEmitter, inject, Input, Output, ElementRef } from '@angular/core';
import type { OnInit } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { observeFormReset, sameValue } from '@hawiyah/core';
import type { FormResetObserver } from '@hawiyah/core';
import { getGroupControl, observeFailedSubmission } from '@hawiyah/core/internal';
import type { FailedSubmissionObserver } from '@hawiyah/core/internal';
import { observeAngularFieldPresence } from './field-presence';
import { injectIsBrowser } from './platform';
import { HwDecoratedControl } from './field';

const copy = <T>(value: unknown): T => (Array.isArray(value) ? [...value] : value) as T;

/** `Given` is what the application may give where that is wider than what the control reports: a read-only list for a list. */
@Directive()
export abstract class HwValueControl<T extends Given, Given = T> extends HwDecoratedControl implements ControlValueAccessor, OnInit {
  constructor() {
    super();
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
  @Input() name = '';
  /** Id of the form that owns the control when it is not a descendant of it; written on every native control. */
  @Input() form: string | null = null;
  @Input() value!: Given;
  @Output() readonly valueChange = new EventEmitter<T>();
  /** Focus entered the control, and left it. The native events do not bubble to the host. */
  @Output('focused') readonly focusEvents = new EventEmitter<FocusEvent>();
  @Output('blurred') readonly blurEvents = new EventEmitter<FocusEvent>();
  protected onChange: (value: T) => void = () => {};
  protected onTouched: () => void = () => {};
  private formsBound = false;
  private initial!: Given;
  /** The value held after the first inputs is what a native reset restores while no Angular Forms directive is attached. */
  ngOnInit(): void { this.initial = copy(this.value); }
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
  protected resetFromForm(): void {
    if (!this.formsBound && !sameValue(this.value, this.initial)) { const initial = copy<T>(this.initial); this.value = initial; this.valueChange.emit(initial); }
    this.afterReset(); this.syncDom(); this.changeDetector.markForCheck();
  }
}

/** A control that can be read-only, which a native select and a file input cannot. */
@Directive()
export abstract class HwEditableControl<T extends Given, Given = T> extends HwValueControl<T, Given> {
  @Input({transform: booleanAttribute}) override set readOnly(value: boolean) { super.readOnly = value; }
  override get readOnly(): boolean { return super.readOnly; }
}

/** Null writes from Angular form reset restore each control's empty value. */
@Directive()
export abstract class HwExpandedValueControl<T extends Given, Given = T> extends HwEditableControl<T, Given> {
  protected abstract emptyValue(): T;
  override writeValue(value: Given | null): void { super.writeValue(value ?? this.emptyValue()); }
  protected override update(value: T): void { if (!this.readOnly) super.update(value); }
}
