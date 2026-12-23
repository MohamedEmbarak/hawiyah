import { booleanAttribute, Component, ElementRef, EventEmitter, forwardRef, Input, Output, ViewChild } from '@angular/core';
import type { SimpleChanges } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { getSearchSuggestions, isDisabled, observeScriptFocus, requestSearchDialogClose } from '@hawiyah/core/internal';
import type { ScriptFocus } from '@hawiyah/core/internal';
import { HwTexts } from './text';
import { controlAria, HwFieldFrameComponent } from './field';
import { HwExpandedValueControl } from './value-control';

@Component({selector: 'hw-search-field', exportAs: 'hwSearchField', standalone: true, imports: [HwFieldFrameComponent], providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwSearchFieldComponent), multi: true}], template: `
@let field = frame;<div #searchRoot class="hw-field hw-search-field" [hw-field-frame]="field"><div class="hw-input-group"><div class="hw-search-control">
<input #input class="hw-input" [attr.data-size]="field.size" [attr.data-variant]="field.variant" type="search" [autofocus]="autofocus" [id]="controlId" [value]="value" [attr.name]="name || null" [attr.form]="form" [disabled]="disabled" [readOnly]="readOnly" [required]="required" [attr.placeholder]="placeholder || null" [attr.autocomplete]="autocomplete || (suggestions !== undefined ? 'off' : null)" ${controlAria} [attr.role]="suggestions !== undefined ? 'combobox' : null" [attr.aria-autocomplete]="suggestions !== undefined ? 'list' : null" [attr.aria-expanded]="suggestions !== undefined ? expanded : null" [attr.aria-controls]="suggestions !== undefined ? listId : null" [attr.aria-activedescendant]="expanded && active >= 0 && active < matches.length ? listId + '-' + active : null" (input)="inputChanged($event)" (keydown)="searchKey($event)" (focus)="focused(); focusEvents.emit($event)" (compositionstart)="compositionStart()" (compositionend)="compositionEnd()" (blur)="blurred(); blurEvents.emit($event)">
<button type="button" class="hw-button hw-search-clear" data-variant="ghost" data-size="md" [hidden]="!value || readOnly" [disabled]="disabled" [attr.aria-controls]="controlId" [attr.aria-label]="texts.need('clearLabel', clearLabel)" (pointerdown)="keepFocus($event)" (mousedown)="keepFocus($event)" (click)="clear()"><span class="hw-search-clear-icon" aria-hidden="true"></span></button>
@if (suggestions !== undefined) {<div class="hw-search-suggestions" [id]="listId" role="listbox" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="field.labelId" [hidden]="!expanded">@for (match of matches; track match.value; let i = $index) {<div class="hw-search-option" dir="auto" [id]="listId + '-' + i" role="option" [attr.aria-selected]="active === i" (pointerdown)="keepFocus($event)" (mousedown)="keepFocus($event)" (click)="choose(i)">@for (segment of match.segments; track $index) {@if (segment.match) {<strong>{{ segment.text }}</strong>} @else {{{ segment.text }}}}</div>}</div>}
</div>@if (showSearchButton) {<button type="button" class="hw-button hw-search-submit" data-variant="primary" [attr.data-size]="field.size" [disabled]="disabled" [attr.aria-label]="texts.need('searchLabel', searchLabel, 'showSearchButton is on')" (click)="search()"><span class="hw-search-submit-icon" aria-hidden="true"></span></button>}</div>
@if (suggestions !== undefined) {<span class="hw-sr-only" role="status" aria-live="polite" aria-atomic="true">{{ opened && !readOnly && !disabled && !composing && value.trim() ? texts.call('getResultsMessage', getResultsMessage, [matches.length], 'suggestions are given') : '' }}</span>}</div>`})
export class HwSearchFieldComponent extends HwExpandedValueControl<string> {
  override value = ''; protected emptyValue() {return '';}
  // The field label names the input unless aria-label, aria-labelledby or a surrounding hw-field does.
  protected override resolveFrame() {return super.resolveFrame({texts: this.texts});}
  @Input() override size?: 'sm' | 'md' | 'lg'; @Input() override variant?: 'outline' | 'filled';
  @Input() placeholder = ''; /** Written only when given; `off` while there are suggestions, so that the browser shows no second list. */ @Input() autocomplete = ''; @Input({transform: booleanAttribute}) autofocus = false; /** Accessible name of the clear button. */ @Input() clearLabel = ''; /** Accessible name of the search button. Required when showSearchButton is on. */ @Input() searchLabel = '';
  @Input() suggestions?: readonly string[]; @Input() maxSuggestions = 8;
  /** Live-region announcement of the suggestion count. Required when suggestions are given. */
  @Input() getResultsMessage?: string | ((count: number) => string);
  protected readonly texts = new HwTexts('hw-search-field');
  /** The search button is rendered only on request; Enter runs the search without it. */
  @Input({transform: booleanAttribute}) showSearchButton = false;
  @Output() readonly searched = new EventEmitter<string>();
  @ViewChild('input') private input?: ElementRef<HTMLInputElement>; @ViewChild('searchRoot', {read: ElementRef}) private searchRoot?: ElementRef<HTMLElement>;
  protected composing = false; protected opened = false; protected active = -1;
  private expectedValue?: string; private suggestionSignature?: string; private observer?: MutationObserver;
  private outside = (event: Event) => {if (!this.searchRoot?.nativeElement.contains(event.target as Node)) {this.close();this.changeDetector.markForCheck();}};
  protected get listId(): string {return `${this.controlId}-suggestions`;}
  protected get matches() {return getSearchSuggestions(this.value || '', this.suggestions ?? [], this.maxSuggestions);}
  protected get expanded(): boolean {return this.opened && this.suggestions !== undefined && !this.disabled && !this.readOnly && !this.composing && this.matches.length > 0;}
  private editable(): boolean {return !!this.input && !this.readOnly && !this.input.nativeElement.readOnly && !isDisabled(this.input.nativeElement);}
  private close(): void {this.opened = false;this.active = -1;}
  /** Tells a script that moves the focus here from the reader: only the reader opens the suggestions by reaching the input. */
  private script?: ScriptFocus;
  protected focused(): void {if (this.editable() && !this.composing && !this.script?.active) this.opened = true;}
  protected blurred(): void {this.touch();this.close();}
  protected compositionStart(): void {this.composing = true;this.close();}
  protected compositionEnd(): void {this.composing = false;if (this.editable()) this.opened = true;}
  protected keepFocus(event: MouseEvent): void {if (event.button === 0) event.preventDefault();}
  protected inputChanged(event: Event): void {if (event.defaultPrevented || !this.editable()) return;this.expectedValue = (event.target as HTMLInputElement).value;this.update(this.expectedValue);this.active = -1;this.opened = !this.composing;}
  protected clear(): void {if (!this.editable()) return;this.expectedValue = '';this.update('');this.focus();this.close();}
  protected choose(index: number): void {if (!this.editable() || this.composing) return;const match = this.matches[index];if (!match) return;this.expectedValue = match.value;this.update(match.value);this.focus();this.close();}
  protected search(): void {if (!this.input || isDisabled(this.input.nativeElement) || this.composing) return;const query = this.value.trim();if (query) this.searched.emit(query);this.close();}
  protected searchKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || this.composing || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || !this.input || isDisabled(this.input.nativeElement)) return;
    if (event.key === 'Escape' && this.expanded) {event.preventDefault();event.stopPropagation();this.close();return;}
    if (event.key === 'Escape' && requestSearchDialogClose(this.input.nativeElement)) {event.preventDefault();event.stopPropagation();return;}
    const count = this.matches.length;
    if (this.editable() && count && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {event.preventDefault();this.opened = true;this.active = event.key === 'ArrowDown' ? (this.active + 1) % count : this.active <= 0 ? count - 1 : this.active - 1;return;}
    if (event.key === 'Enter') {if (this.expanded && this.active >= 0) {event.preventDefault();this.choose(this.active);} else this.search();}
  }
  ngOnChanges(changes: SimpleChanges): void {
    const signature = JSON.stringify(this.suggestions);
    if (signature !== this.suggestionSignature || changes['maxSuggestions'] || changes['readOnly'] || changes['disabled']) this.close();
    this.suggestionSignature = signature;
    if (changes['value']) {if (this.value !== this.expectedValue) this.close();this.active = -1;this.expectedValue = undefined;}
  }
  ngAfterViewInit(): void {
    const input = this.input!.nativeElement;input.ownerDocument.addEventListener('pointerdown', this.outside);
    this.script = observeScriptFocus(input);
    const Observer = input.ownerDocument.defaultView?.MutationObserver;
    this.observer = Observer ? new Observer(() => {if (input.readOnly || isDisabled(input)) {this.close();this.changeDetector.markForCheck();}}) : undefined;
    this.observer?.observe(input, {attributes: true, attributeFilter: ['readonly','disabled','aria-disabled']});
    for (let parent = input.parentElement; parent; parent = parent.parentElement) if (parent.localName === 'fieldset') this.observer?.observe(parent, {attributes: true, attributeFilter: ['disabled']});
  }
  ngAfterViewChecked(): void {
    if (!this.expanded || this.active < 0) return;const list = this.input?.nativeElement.ownerDocument.getElementById(this.listId), option = list?.children[this.active] as HTMLElement | undefined;
    if (!list || !option) return;const outer = list.getBoundingClientRect(), inner = option.getBoundingClientRect();if (inner.top < outer.top) list.scrollTop -= outer.top - inner.top;else if (inner.bottom > outer.bottom) list.scrollTop += inner.bottom - outer.bottom;
  }
  override writeValue(value: string | null): void {super.writeValue(value);this.close();this.composing = false;}
  protected override afterReset(): void {this.close();this.composing = false;}
  protected override syncDom(): void {if (this.input) this.input.nativeElement.value = this.value;}
  override setDisabledState(disabled: boolean): void {super.setDisabledState(disabled);if (disabled) this.close();}
  ngOnDestroy(): void {this.observer?.disconnect();this.script?.destroy();this.input?.nativeElement.ownerDocument.removeEventListener('pointerdown', this.outside);}
}
