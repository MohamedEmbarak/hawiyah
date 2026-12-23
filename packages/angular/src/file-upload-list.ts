import { AfterViewChecked, Component, DoCheck, ElementRef, EventEmitter, Input, Output, ViewChild, booleanAttribute, signal } from '@angular/core';
import { fileUploadProgress, prepareRemovalFocus, type FileUploadItem } from '@hawiyah/core';
import { createFileUploadAnnouncer, type FileUploadStatus } from '@hawiyah/core/internal';
import { HwObservedEmitter } from './platform';
import { HwNamedRoot } from './root-name';
import { HwTexts } from './text';

export type HwFileUploadItem = FileUploadItem;
/** The files are application state: (removed) and (retried) report the id, and the application changes `files`.
 * A button that disappears hands focus to the same button of the next file, else of the previous one, else to the list. */
@Component({
  selector: 'hw-file-upload-list', exportAs: 'hwFileUploadList', standalone: true,
  template: `<div class="hw-file-upload-list"><ul #list class="hw-upload-list" role="list" [attr.tabindex]="hasRemoveListener() || hasRetryListener() ? -1 : null" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">@for (file of files; track file.id) {
    <li class="hw-upload-item" [attr.data-status]="file.status" [attr.data-message]="file.message ? true : null">
      <span class="hw-upload-name">@if (file.href) {<a class="hw-link" [href]="file.href"><bdi>{{file.name}}</bdi></a>} @else {<bdi>{{file.name}}</bdi>}</span>
      @if (file.size) {<span class="hw-file-size">{{file.size}}</span>}
      <span class="hw-upload-status">{{statusText(file)}}</span>
      @if (file.status === 'uploading') {<progress max="100" [attr.value]="progress(file.progress)" [attr.aria-label]="texts.call('getProgressLabel', getProgressLabel, [file.name], 'a file is uploading')"></progress>}
      @if (hasRetryListener() && file.status === 'error') {<button type="button" class="hw-button hw-upload-retry" data-variant="ghost" data-size="sm" data-hw-retry [disabled]="disabled" [attr.aria-label]="texts.call('getRetryLabel', getRetryLabel, [file.name], 'a retried listener is bound')" (click)="act(retried, file, $event)">{{texts.need('retryLabel', retryLabel, 'a retried listener is bound')}}</button>}
      @if (hasRemoveListener() && file.removable !== false) {<button type="button" class="hw-button hw-upload-remove" data-variant="ghost" data-size="sm" data-hw-remove [disabled]="disabled" [attr.aria-label]="texts.call('getRemoveLabel', getRemoveLabel, [file.name], 'a removed listener is bound')" (click)="act(removed, file, $event)">{{texts.need('removeLabel', removeLabel, 'a removed listener is bound')}}</button>}
    </li>
  }</ul><div class="hw-sr-only" role="status">@for (file of announced; track file.id) {<p><bdi>{{file.name}}</bdi> {{file.text}}</p>}</div></div>`,
})
export class HwFileUploadListComponent<Item extends HwFileUploadItem = HwFileUploadItem> extends HwNamedRoot implements DoCheck, AfterViewChecked {
  /** `label`, or an aria-label or aria-labelledby on the host, names the list. */
  @Input({ required: true }) files: readonly Item[] = [];
  /** Status texts. Each is needed only while a file has that status and no `message`. */
  @Input() selectedLabel = '';
  @Input() uploadingLabel = '';
  @Input() completeLabel = '';
  @Input() errorLabel = '';
  /** Text of the remove button, which is rendered while a (removed) listener is bound, and its accessible name for one file. */
  @Input() removeLabel = '';
  @Input() getRemoveLabel?: string | ((name: string) => string);
  /** Text of the retry button of a failed file, which is rendered while a (retried) listener is bound, and its accessible name for one file. */
  @Input() retryLabel = '';
  @Input() getRetryLabel?: string | ((name: string) => string);
  /** Accessible name of the progress bar of one file. Required while a file is uploading. */
  @Input() getProgressLabel?: string | ((name: string) => string);
  @Input({ transform: booleanAttribute }) disabled = false;
  protected readonly hasRemoveListener = signal(false);
  protected readonly hasRetryListener = signal(false);
  @Output() readonly removed: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasRemoveListener.set(observed));
  @Output() readonly retried: EventEmitter<string> = new HwObservedEmitter<string>(observed => this.hasRetryListener.set(observed));
  @ViewChild('list') private list?: ElementRef<HTMLElement>;
  protected readonly progress = fileUploadProgress;
  protected readonly texts = new HwTexts('hw-file-upload-list');
  protected announced: readonly FileUploadStatus[] = [];
  private readonly announce = createFileUploadAnnouncer();
  private pending?: () => void;
  protected statusText(file: FileUploadItem): string | null {
    return file.message || this.texts.need(`${file.status}Label`, this[`${file.status}Label`], `a file has the status "${file.status}" and no message`);
  }
  ngDoCheck(): void { this.announced = this.announce(this.files.map(file => ({ id: file.id, name: file.name, status: file.status, text: this.statusText(file) ?? undefined, message: file.message }))); }
  protected act(output: EventEmitter<string>, file: FileUploadItem, event: Event): void {
    const list = this.list?.nativeElement;
    this.pending = list ? prepareRemovalFocus(list, event.currentTarget as HTMLElement, { item: ':scope > li', control: output === this.retried ? '[data-hw-retry]' : '[data-hw-remove]', fallback: list }) : undefined;
    output.emit(file.id);
  }
  /** After every check: the application may take the file away only after its server has answered. */
  ngAfterViewChecked(): void { this.pending?.(); }
}
