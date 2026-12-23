import { booleanAttribute, Component, ElementRef, EventEmitter, forwardRef, Input, Output, ViewChild } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { evaluateFileSelection } from '@hawiyah/core';
import { hasText, isDisabled, isFileDrag } from '@hawiyah/core/internal';
import { writeFiles } from './platform';
import { HwTexts } from './text';
import { controlAria, controlFocus, fieldDescriptionIds, fieldEnd, fieldLabel } from './field-templates';
import { HwExpandedValueControl } from './value-control';

/** The dropzone renders no file list: the native input shows the names, and an hw-file-upload-list can be projected after the status. */
@Component({selector: 'hw-file-dropzone', exportAs: 'hwFileDropzone', standalone: true, providers: [{provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwFileDropzoneComponent), multi: true}], template: `<div #root class="hw-field hw-file-dropzone" [attr.data-state]="dragging ? 'dragging' : rejectedFiles.length || error ? 'error' : null" [attr.data-hw-readonly]="readOnly ? 'true' : null" (dragover)="dragover($event)" (dragleave)="dragleave($event)" (drop)="drop($event)">${fieldLabel}@if (texts.need('dropLabel', dropLabel); as instruction) {<p class="hw-file-dropzone-instruction" [id]="decorationId + '-instruction'">{{ instruction }}</p>}<input #input class="hw-input" type="file" [id]="controlId" [name]="name" [attr.accept]="accept || null" [multiple]="multiple" [disabled]="disabled" [required]="required" [attr.capture]="capture || null" [attr.form]="form || null" [attr.aria-disabled]="readOnly ? 'true' : null" ${controlAria} (click)="guardClick($event)" (change)="selected($event)" ${controlFocus}>@if (getSelectedMessage) {<p role="status">{{ value.length ? texts.own('getSelectedMessage', getSelectedMessage, [value]) : '' }}</p>}<ng-content />${fieldEnd}</div>`})
export class HwFileDropzoneComponent extends HwExpandedValueControl<File[], readonly File[]> {
  override value: readonly File[] = []; protected emptyValue() { return []; } @Input() accept = ''; @Input({transform: booleanAttribute}) multiple = false; /** Visible instruction inside the drop area. */ @Input() dropLabel = ''; /** Optional status text after a selection; it receives the selected files. The status element is rendered only while this is bound. */ @Input() getSelectedMessage?: string | ((files: readonly File[]) => string); protected readonly texts = new HwTexts('hw-file-dropzone');
  /** Largest size of one file in bytes. A larger file is rejected. */
  @Input() maxSize?: number;
  /** The native capture attribute: which camera a mobile browser offers. No attribute without it. */
  @Input() capture: 'user' | 'environment' | '' = '';
  /** Text of the error shown after a rejected selection; it receives the rejected files. Required when accept or maxSize is set. */
  @Input() getRejectedMessage?: string | ((rejected: readonly File[]) => string);
  /** The files of the last rejected selection, until the next accepted one or a reset. */
  protected rejectedFiles: readonly File[] = [];
  // The field label names the input unless aria-label, aria-labelledby or a surrounding hw-field does.
  override ngDoCheck(): void {
    super.ngDoCheck();
    if (!this.named) this.texts.need('label', this.label);
    if (this.accept || this.maxSize) this.texts.has('getRejectedMessage', this.getRejectedMessage, 'accept or maxSize is set');
  }
  /** Read-only: the input stays focusable and submitted, and a click does not open the chooser. */
  protected guardClick(event: Event) { if (this.readOnly) event.preventDefault(); }
  private get rejection(): string | null { return this.rejectedFiles.length ? this.texts.call('getRejectedMessage', this.getRejectedMessage, [this.rejectedFiles], this.accept || this.maxSize ? 'accept or maxSize is set' : 'a selection was rejected') : null; }
  /** The application's error wins; a rejection is the message the component produces, rendered as an alert. It sets no custom validity. */
  protected override get shownError(): string { return this.error || this.rejection || ''; }
  protected override get invalid(): true | null { return super.invalid || this.rejectedFiles.length ? true : null; }
  /** The instruction describes the input, after the application's and the field's ids and ahead of the hint and the error. */
  protected override get descriptionIds(): string | null { return fieldDescriptionIds(this.ariaDescribedby, this.field?.descriptionIds, hasText(this.dropLabel) ? `${this.decorationId}-instruction` : '', this.hint && `${this.decorationId}-hint`, this.shownError && `${this.decorationId}-error`); }
  @Output() readonly rejected = new EventEmitter<File[]>(); @ViewChild('input') private input?: ElementRef<HTMLInputElement>; @ViewChild('root') private root?: ElementRef<HTMLElement>; protected dragging = false;
  private get unavailable() { return this.disabled || this.readOnly || !this.input || isDisabled(this.input.nativeElement); }
  // A batch replaces the selection, and a batch with any rejected file leaves the dropzone empty.
  private commit(files: File[], list?: FileList) {
    if (this.unavailable) return;
    const input = this.input!.nativeElement, result = evaluateFileSelection(files, {accept: this.accept, multiple: this.multiple, maxSize: this.maxSize});
    if (result.rejected.length) {
      input.value = ''; this.rejectedFiles = result.rejected; this.rejected.emit(result.rejected);
      if (this.value.length) this.update([]);
    } else {
      // A drop assigns its own file list; a browser that refuses it leaves the selection as it was.
      if (list) { try { input.files = list; } catch { return; } }
      this.rejectedFiles = [];
      if (files.length || this.value.length) this.update(files);
    }
    this.touch();
  }
  protected selected(event: Event) { this.commit(Array.from((event.target as HTMLInputElement).files ?? [])); }
  // Only file drags are cancelled; over an unavailable zone the drop effect says that nothing will be taken.
  protected dragover(event: DragEvent) { if (!isFileDrag(event.dataTransfer)) return; event.preventDefault(); const blocked = this.unavailable; if (event.dataTransfer) event.dataTransfer.dropEffect = blocked ? 'none' : 'copy'; this.dragging = !blocked; }
  protected dragleave(event: DragEvent) { if (!this.root?.nativeElement.contains(event.relatedTarget as Node | null)) this.dragging = false; }
  protected drop(event: DragEvent) { event.preventDefault(); this.dragging = false; if (event.dataTransfer) this.commit(Array.from(event.dataTransfer.files), event.dataTransfer.files); }
  override writeValue(value: readonly File[] | null) { super.writeValue(value); this.rejectedFiles = []; if (!this.value.length && this.input) this.input.nativeElement.value = ''; }
  protected override afterReset() { this.rejectedFiles = []; this.dragging = false; }
  // The browser emptied the input. The files the control still holds are assigned back; where that is not
  // possible the control reports the empty selection, so that held, shown and submitted value agree.
  protected override syncDom() { if (!writeFiles(this.input?.nativeElement, this.value)) { const none: File[] = []; this.value = none; this.onChange(none); this.valueChange.emit(none); } }
}
