import { booleanAttribute, Component, forwardRef, Input, ViewChild, ElementRef } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { writeFiles } from './platform';
import { controlAria, controlFocus, HwFieldFrameComponent } from './field';
import { HwValueControl } from './value-control';

/** Content projected into hw-file-upload follows the input, for example an hw-file-upload-list. */
@Component({ selector: 'hw-file-upload', exportAs: 'hwFileUpload', standalone: true, imports: [HwFieldFrameComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HwFileUploadComponent), multi: true }],
  template: `@let field = frame;<div class="hw-field hw-upload" [hw-field-frame]="field"><input #fileInput class="hw-input" type="file" [id]="controlId" [attr.name]="name || null" [attr.accept]="accept || null" [multiple]="multiple" [disabled]="disabled" [required]="required" [attr.capture]="capture || null" [attr.form]="form || null" ${controlAria} (change)="filesChanged($event)" ${controlFocus}><ng-content /></div>` })
export class HwFileUploadComponent extends HwValueControl<File[], readonly File[]> {
  override value: readonly File[] = [];
  @Input() accept = '';
  @Input({transform: booleanAttribute}) multiple = false;
  /** The native capture attribute: which camera a mobile browser offers. No attribute without it. */
  @Input() capture: 'user' | 'environment' | '' = '';
  @ViewChild('fileInput') private fileInput?: ElementRef<HTMLInputElement>;
  protected filesChanged(event: Event): void { this.update(Array.from((event.target as HTMLInputElement).files ?? [])); }
  override writeValue(value: readonly File[] | null): void {
    super.writeValue(value ?? []);
    // Browsers only allow programmatic clearing, never assigning a local file.
    if (!value?.length && this.fileInput) this.fileInput.nativeElement.value = '';
  }
  // The browser emptied the input. The files the control still holds are assigned back; where that is not
  // possible the control reports the empty selection, so that held, shown and submitted value agree.
  protected override syncDom(): void { if (!writeFiles(this.fileInput?.nativeElement, this.value)) { const none: File[] = []; this.value = none; this.onChange(none); this.valueChange.emit(none); } }
}
