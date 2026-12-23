import { booleanAttribute, Component, EventEmitter, forwardRef, HostListener, inject, Input, Output, ViewChild, ElementRef } from '@angular/core';
import type { AfterViewInit, OnChanges, SimpleChanges } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import type { Option } from '@hawiyah/core';
import { createComboboxState, getComboboxCommitOption, getComboboxOptions, getListboxPageSize, isDisabled, observeScriptFocus, transitionCombobox } from '@hawiyah/core/internal';
import type { ComboboxEvent, ScriptFocus } from '@hawiyah/core/internal';
import { setConstraintValidity } from './platform';
import { HwTexts } from './text';
import { controlAria, HwFieldFrameComponent } from './field';
import { HwEditableControl } from './value-control';

/** The field is div.hw-field; div.hw-combobox wraps only the input, the hidden input, the list and the status, because
 * the list is positioned against it. Hint and error follow the box. */
@Component({ selector: 'hw-combobox', exportAs: 'hwCombobox', standalone: true, imports: [HwFieldFrameComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwComboboxComponent), multi: true }],
  template: `@let field = frame;<div class="hw-field" [hw-field-frame]="field"><div class="hw-combobox"><input #input type="text" class="hw-input" [attr.data-size]="field.size" [attr.data-variant]="field.variant" role="combobox" aria-autocomplete="list" autocomplete="off" [id]="controlId" [attr.form]="form" [value]="state.query" [disabled]="disabled" [readOnly]="readOnly" [attr.aria-readonly]="readOnly || null" [required]="required" [attr.placeholder]="placeholder || null" [attr.aria-expanded]="state.open" [attr.aria-controls]="controlId + '-listbox'" [attr.aria-activedescendant]="state.open && state.activeIndex >= 0 ? controlId + '-option-' + state.activeIndex : null" ${controlAria} (input)="inputChanged($event)" (compositionstart)="composing = true" (compositionend)="compositionEnded($event)" (focus)="script?.active || dispatch({type: 'open'}); focusEvents.emit($event)" (click)="dispatch({type: 'open'})" (keydown)="keydown($event)" (blur)="blur($event)"><input type="hidden" [attr.name]="name || null" [attr.form]="form" [value]="state.value" [disabled]="disabled"><ul #list class="hw-listbox" role="listbox" [id]="controlId + '-listbox'" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="field.labelId" [hidden]="!state.open">@for (option of visibleOptions; track option.value; let i = $index) {<li class="hw-option" role="option" [id]="controlId + '-option-' + i" [attr.aria-selected]="state.value === option.value" [attr.aria-disabled]="option.disabled || null" [attr.data-active]="state.activeIndex === i ? '' : null" (mousedown)="$event.preventDefault()" (click)="select(option)">{{ option.label }}</li>}@if (visibleOptions.length === 0) {<li class="hw-hint" role="presentation">{{ texts.need('emptyMessage', emptyMessage) }}</li>}</ul><span class="hw-sr-only" role="status" aria-live="polite" aria-atomic="true">{{ state.open ? texts.call('getResultsMessage', getResultsMessage, [visibleOptions.length]) : '' }}</span></div></div>` })
export class HwComboboxComponent extends HwEditableControl<string> implements OnChanges, AfterViewInit {
  override value = '';
  @Input() override size?: 'sm' | 'md' | 'lg';
  @Input() override variant?: 'outline' | 'filled' | 'filled-darker';
  @Input() options: readonly Option[] = [];
  @Input() placeholder = '';
  /** Shown in the list when nothing matches. */
  @Input({required: true}) emptyMessage = '';
  /** Custom validity message while a required combobox has no selected option. Required when required is set. */
  @Input() requiredMessage = '';
  /** Live-region announcement of the number of matches. */
  @Input() getResultsMessage?: string | ((count: number) => string);
  /** Whether the list is open. A value written once is the initial state; the component then updates it, so [(open)] works.
   * Always closed while the control is disabled or read-only. */
  @Input({transform: booleanAttribute}) open = false;
  /** The reader opened or closed the list, or a form reset closed it. Not emitted when the application changes `open`. */
  @Output() readonly openChange = new EventEmitter<boolean>();
  /** The text of every accepted input event. Selecting an option, a reset and application writes do not emit it. */
  @Output() readonly queryChange = new EventEmitter<string>();
  protected readonly texts = new HwTexts('hw-combobox');
  constructor() { super(); this.texts.watch(() => this.syncValidity()); }
  @ViewChild('input') private input?: ElementRef<HTMLInputElement>;
  @ViewChild('list') private list?: ElementRef<HTMLUListElement>;
  protected state = createComboboxState([]);
  protected composing = false;
  private readonly host = inject(ElementRef<HTMLElement>);
  private disabledObserver?: MutationObserver;
  private get blocked(): boolean { return this.disabled || this.readOnly || !!(this.input && isDisabled(this.input.nativeElement)); }
  protected get visibleOptions(): Option[] { return getComboboxOptions(this.state, this.options); }
  ngOnChanges(changes: SimpleChanges): void {
    if (this.value !== this.state.value || !this.state.query || (changes['options'] && this.state.value)) this.state = { ...createComboboxState(this.options, this.value), open: this.state.open };
    else if (changes['options'] && this.state.open) this.dispatch({type: 'open'}, false);
    // The application's request; a blocked control refuses it. Nothing is emitted inside change detection.
    if (changes['open'] && this.open !== this.state.open) { this.dispatch({type: this.open ? 'open' : 'close'}, false); this.open = this.state.open; }
    if (this.blocked) this.dispatch({type: 'close'}, false);
    this.syncValidity();
  }
  protected override fieldChanged(): void { if (this.blocked) this.dispatch({type: 'close'}, false); this.syncValidity(); }
  ngAfterViewInit(): void {
    this.syncValidity();
    const input = this.input?.nativeElement;
    if (!input) return;
    this.script = observeScriptFocus(input);
    const Observer = input.ownerDocument.defaultView?.MutationObserver;
    if (Observer) {
      this.disabledObserver = new Observer(() => { if (this.blocked) this.dispatch({type: 'close'}, false); this.syncValidity(); this.changeDetector.markForCheck(); });
      for (let ancestor = input.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (ancestor.localName === 'fieldset') this.disabledObserver.observe(ancestor, { attributes: true, attributeFilter: ['disabled'] });
      }
    }
  }
  ngOnDestroy(): void { this.disabledObserver?.disconnect(); this.script?.destroy(); }
  private get constrained(): boolean { return this.required && !this.disabled && !this.state.value; }
  /** A violated constraint without a message still blocks submission; it is exposed as invalid only after a failed submission. */
  private syncValidity(): void {
    setConstraintValidity(this.input?.nativeElement, this.constrained, this.constrained ? this.texts.need('requiredMessage', this.requiredMessage, 'required is set') : null);
    // The text of a new selection is rendered after this call, so the native required state of the input is not read here.
    if (this.submissionInvalid && !this.constrained) this.submissionInvalid = false;
  }
  override writeValue(value: string): void { super.writeValue(value ?? ''); this.state = { ...createComboboxState(this.options, value ?? ''), open: this.state.open }; this.syncValidity(); }
  override setDisabledState(disabled: boolean): void { super.setDisabledState(disabled); if (disabled) this.dispatch({type: 'close'}, false); this.syncValidity(); }
  /** `notify` is false for changes the application made: only the reader's actions and a form reset emit openChange. */
  protected dispatch(event: ComboboxEvent, notify = true): void {
    if (this.blocked && event.type !== 'close' && event.type !== 'reset') return;
    const wasOpen = this.state.open;
    this.state = transitionCombobox(this.state, event, this.options); this.syncValidity();
    if (this.state.open !== wasOpen) { this.open = this.state.open; if (notify) this.openChange.emit(this.open); }
  }
  protected override afterReset(): void {
    const wasOpen = this.state.open;
    this.state = createComboboxState(this.options, this.value); this.composing = false;
    if (wasOpen) { this.open = false; this.openChange.emit(false); }
    this.syncValidity();
  }
  protected override syncDom(): void { if (this.input) this.input.nativeElement.value = this.state.query; }
  protected inputChanged(event: Event): void { if (!this.composing && !(event as InputEvent).isComposing) this.search((event.target as HTMLInputElement).value); }
  protected compositionEnded(event: Event): void { this.composing = false; this.search((event.target as HTMLInputElement).value); }
  @HostListener('document:pointerdown', ['$event']) protected outside(event: Event): void { if (!this.host.nativeElement.contains(event.target as Node)) this.dispatch({type: 'close'}); }
  private search(query: string): void { if (this.blocked) { if (this.input) this.input.nativeElement.value = this.state.query; return; } this.dispatch({type: 'input', query}); this.queryChange.emit(query); if (this.state.value !== this.value) this.update(this.state.value); }
  /** Tells a script that moves the focus here from the reader: only the reader opens the list by reaching the input. */
  protected script?: ScriptFocus;
  protected select(option: Option): void { if (this.blocked || option.disabled) return; this.dispatch({type: 'select', value: option.value}); if (this.state.value !== this.value) this.update(this.state.value); this.input?.nativeElement.focus(); }
  protected blur(event: FocusEvent): void { this.dispatch({type: 'close'}); this.touch(); this.blurEvents.emit(event); }
  protected keydown(event: KeyboardEvent): void {
    if (event.isComposing || this.composing || event.altKey || event.ctrlKey || event.metaKey || this.blocked) return;
    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowUp' || (this.state.open && (key === 'PageDown' || key === 'PageUp'))) {
      event.preventDefault(); this.dispatch({type: 'navigate', key, pageSize: getListboxPageSize(this.list?.nativeElement)});
      this.changeDetector.detectChanges();
      this.input?.nativeElement.ownerDocument.getElementById(`${this.controlId}-option-${this.state.activeIndex}`)?.scrollIntoView?.({block: 'nearest'});
    } else if (key === 'Home' || key === 'End' || key === 'ArrowLeft' || key === 'ArrowRight') {
      // The input is editable: the caret moves, and visual focus returns from the list to the input.
      if (this.state.open && this.state.activeIndex >= 0) this.dispatch({type: 'deactivate'});
    } else if (key === 'Enter') {
      // The active option, else the best match of a typed query; otherwise Enter stays with the form.
      const option = getComboboxCommitOption(this.state, this.options); if (option) { event.preventDefault(); this.select(option); }
    } else if (event.key === 'Escape' && this.state.open) { event.preventDefault(); event.stopPropagation(); this.dispatch({type: 'close'}); }
    else if (event.key === 'Tab') this.dispatch({type: 'close'});
  }
}
