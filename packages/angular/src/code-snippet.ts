import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectorRef, Component, ElementRef, EventEmitter, inject, Input, numberAttribute, Output, TemplateRef, ViewChild } from '@angular/core';
import type { SimpleChanges } from '@angular/core';
import { checkSingleLine, codeLines, foldedLines, hasText, observeCodeArea, revealFolded } from '@hawiyah/core/internal';
import type { CodeArea } from '@hawiyah/core/internal';
import { HwCopyButtonComponent } from './copy-button';
import { injectId } from './ids';
import { observeHost } from './platform';
import { HwTexts } from './text';

const copy = '<ng-container [ngTemplateOutlet]="copy" />';
/** A piece of code with its name and a button that copies it. The listing is a stop for Tab only while it scrolls. */
@Component({
  selector: 'hw-code-snippet', exportAs: 'hwCodeSnippet', standalone: true, imports: [HwCopyButtonComponent, NgTemplateOutlet], host: { '[attr.title]': 'null' },
  template: `<div class="hw-code-snippet hw-code-block" [attr.data-variant]="variant || null" [attr.data-wrap]="wraps || null" [attr.data-expanded]="folded ? expanded : null">@if (caption) {<div class="hw-code-block-header"><span class="hw-code-block-title"><bdi>{{ caption }}</bdi></span>${copy}</div>}<pre #listing class="hw-code-block-content" [id]="codeId" dir="ltr" translate="no" [attr.role]="tabStop ? 'group' : null" [attr.aria-label]="name(tabStop, texts.need('label', label))" [attr.tabindex]="tabStop ? 0 : null" [attr.data-overflow]="wraps ? null : area.overflow" [style.--hw-code-snippet-lines]="folded || null"><code>@if (codeTemplate) {<ng-container [ngTemplateOutlet]="codeTemplate" [ngTemplateOutletContext]="{ $implicit: shown }" />} @else if (lineNumbers && !singleLine) {@for (line of lines; track $index) {<span class="hw-code-line">{{ line }}</span>}} @else {{{ shown }}}</code></pre>@if (!caption) {${copy}}@if (folded) {<div class="hw-code-block-more"><button type="button" class="hw-button" data-variant="ghost" data-size="sm" [attr.aria-expanded]="expanded" [attr.aria-controls]="codeId" (click)="toggle()">{{ expanded ? texts.need('collapseLabel', collapseLabel) : texts.need('expandLabel', expandLabel) }}</button></div>}</div><ng-template #copy>@if (copyable) {<div class="hw-code-block-actions"><hw-copy-button size="sm" [text]="code" [label]="texts.shared('copyLabel', copyLabel)!" [copiedMessage]="texts.shared('copiedMessage', copiedMessage)!" [failedMessage]="texts.shared('failedMessage', failedMessage)!" /></div>}</ng-template>`,
})
export class HwCodeSnippetComponent {
  /** The listing has this id with -code at its end. */
  @Input() id = injectId('hw-code-snippet');
  /** Name of the listing for a screen reader. */
  @Input({ required: true }) label = '';
  /** What is copied and, without codeTemplate, what is shown. */
  @Input({ required: true }) code = '';
  /** A file name or a caption above the code. */
  @Input() title = '';
  /** Name of the copy button. It is needed, like the two messages. */
  @Input() copyLabel = ''; @Input() copiedMessage = ''; @Input() failedMessage = '';
  /** single-line shows one line of code in the height of a control. */
  @Input() variant?: 'multi-line' | 'single-line';
  /** Wraps long lines, so that nothing scrolls. */
  @Input({ transform: booleanAttribute }) wrap = false;
  /** Numbers the lines. The numbers are neither read nor copied. */
  @Input({ transform: booleanAttribute }) lineNumbers = false;
  /** Folds a longer block to this many lines once the script runs, and needs expandLabel and collapseLabel for the button below. */
  @Input({ transform: numberAttribute }) visibleLines?: number;
  @Input() expandLabel = ''; @Input() collapseLabel = '';
  /** Whether a block with visibleLines shows all of them. */
  @Input({ transform: booleanAttribute }) expanded = false;
  @Output() readonly expandedChange = new EventEmitter<boolean>();
  /** Coloured code of the application, with the classes hw-code-token-*. It receives the code. For lineNumbers it puts every
   * line with its line break into a span.hw-code-line. */
  @Input() codeTemplate?: TemplateRef<{ $implicit: string }>;
  @ViewChild('listing') private listing!: ElementRef<HTMLElement>;
  protected readonly texts = new HwTexts('hw-code-snippet');
  // A server cannot measure, so the listing is a stop for Tab until the browser has.
  protected area: { overflow?: CodeArea['overflow']; tabStop: boolean } = { tabStop: true };
  protected lines: string[] = [];
  private mounted = false;
  private stop?: () => void;
  private readonly changeDetector = inject(ChangeDetectorRef);
  constructor() { observeHost(() => { this.mounted = true; this.observe(); this.changeDetector.detectChanges(); return { destroy: () => this.stop?.() }; }); }
  protected get codeId(): string { return `${this.id}-code`; }
  protected get singleLine(): boolean { return this.variant === 'single-line'; }
  protected get wraps(): boolean { return this.wrap && !this.singleLine; }
  protected get tabStop(): boolean { return this.area.tabStop && !this.wraps; }
  protected get shown(): string { return this.lines.join(''); }
  protected get caption(): string { return !this.singleLine && hasText(this.title) ? this.title : ''; }
  protected get copyable(): boolean {
    const label = this.texts.has('copyLabel', this.copyLabel), copied = this.texts.has('copiedMessage', this.copiedMessage), failed = this.texts.has('failedMessage', this.failedMessage);
    return label && copied && failed;
  }
  /** Without a script, and without a button that shows them again, no line is folded away. */
  protected get folded(): number | undefined {
    if (this.singleLine || !(this.visibleLines! >= 1)) return undefined;
    const expand = this.texts.has('expandLabel', this.expandLabel, 'visibleLines is given'), collapse = this.texts.has('collapseLabel', this.collapseLabel, 'visibleLines is given');
    return this.mounted && expand && collapse ? foldedLines(this.lines.length, this.visibleLines) : undefined;
  }
  protected name(tabStop: boolean, label: string | null): string | null { return tabStop ? label : null; }
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['code']) this.lines = codeLines(this.code);
    if (this.singleLine) checkSingleLine(this.code, { title: this.title, wrap: this.wrap, lineNumbers: this.lineNumbers, visibleLines: this.visibleLines });
    if (this.mounted && (changes['wrap'] || changes['variant'])) this.observe();
  }
  private observe(): void {
    this.stop?.();
    this.stop = this.wraps ? undefined : observeCodeArea(this.listing.nativeElement, state => { this.area = state; this.changeDetector.detectChanges(); });
  }
  protected toggle(): void {
    this.expanded = !this.expanded; this.expandedChange.emit(this.expanded); this.changeDetector.detectChanges();
    if (!this.expanded) revealFolded(this.listing.nativeElement.parentElement!);
  }
}
