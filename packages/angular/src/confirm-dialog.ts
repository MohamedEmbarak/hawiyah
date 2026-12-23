import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, contentChild, Directive, ElementRef, EventEmitter, forwardRef, inject, Input, Output, signal, TemplateRef, ViewChild } from '@angular/core';
import type { OnChanges, SimpleChanges } from '@angular/core';
import { announce } from '@hawiyah/core';
import type { ConfirmOptions, HeadingLevel, IconName } from '@hawiyah/core';
import { createConfirmQuestion, getConfirmFocus, holdFields, normalizeHeadingLevel } from '@hawiyah/core/internal';
import { HwFeaturedIconComponent } from './featured-icon';
import { headingTemplate } from './heading-template';
import { injectId } from './ids';
import { dialogGlyph, HwModalDirective, type DialogTone } from './modal';
import { HwTexts } from './text';

/** What the answer needs beside the button, such as one short field. The dialog has a form then, and stands outside of any other. */
@Directive({selector: 'ng-template[hwConfirmDialogContent]', exportAs: 'hwConfirmDialogContent', standalone: true})
export class HwConfirmDialogContentDirective {
  /** @internal */ readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

const work = `[attr.aria-disabled]="loading ? 'true' : null"`;
const parts = `<div class="hw-dialog-body"><p [id]="titleId + '-description'">{{ read('description') }}</p><ng-container [ngTemplateOutlet]="content()?.template ?? null" /></div><footer class="hw-dialog-footer">@if (shown.cancelLabel) {<button class="hw-button" data-variant="secondary" data-size="md" type="button" ${work} (click)="cancel()">{{ shown.cancelLabel }}</button>}<button class="hw-button" [attr.data-variant]="shownTone === 'danger' ? 'danger' : 'primary'" data-size="md" [attr.type]="content() ? 'submit' : 'button'" [attr.aria-busy]="loading ? 'true' : null" ${work} (click)="press()">{{ read('confirmLabel') }}</button></footer>`;
/** Asks before something that cannot be taken back, or lets the reader take note of a message. An answer has to be given: a press
 * beside the dialog does not close it, and there is no close button in its header. */
// The input named title is not a native tooltip on the wrapper element.
@Component({
  selector: 'hw-confirm-dialog', exportAs: 'hwConfirmDialog', standalone: true, imports: [HwFeaturedIconComponent, NgTemplateOutlet], host: {'[attr.title]': 'null'},
  providers: [{provide: HwModalDirective, useExisting: forwardRef(() => HwConfirmDialogComponent)}],
  template: `<dialog #dialog class="hw-dialog hw-confirm-dialog" role="alertdialog" data-variant="notification" [attr.data-tone]="shownTone" [attr.closedby]="loading ? 'none' : null" [attr.aria-labelledby]="titleId" [attr.aria-describedby]="titleId + '-description'"><header class="hw-dialog-header" [attr.data-icon]="shown.icon === false ? 'none' : null">@if (glyph; as name) {<hw-featured-icon class="hw-dialog-icon" [icon]="name" size="lg" [tone]="shownTone" />}${headingTemplate('titleLevel', "{{ read('title') }}", ' [id]="titleId"')}</header>@if (content()) {<form (submit)="submitted($event)"><ng-container [ngTemplateOutlet]="parts" /></form>} @else {<ng-container [ngTemplateOutlet]="parts" />}</dialog><ng-template #parts>${parts}</ng-template>`,
})
export class HwConfirmDialogComponent extends HwModalDirective implements OnChanges {
  /** The question, which names the dialog. This and the next two are required while the dialog is open. */
  @Input() title = '';
  /** What follows from the answer. A screen reader says it after the title. */
  @Input() description = '';
  /** Says what the button does: "Delete the request", not "Yes". */
  @Input() confirmLabel = '';
  /** Without it the dialog has one button, with which the reader takes note. */
  @Input() cancelLabel = '';
  /** Kind of message. With `danger` the first focus goes to the cancel button. */
  @Input() override tone: DialogTone = 'info';
  /** Icon before the title in place of the one of the tone; `false` leaves it out. */
  @Input() icon?: IconName | false;
  /** Level of the title, 1 to 6. */
  @Input() headingLevel: HeadingLevel = 2;
  /** The application works on the answer: the button stays where it is and keeps the focus, and nothing closes the dialog. */
  @Input({transform: booleanAttribute}) loading = false;
  /** Said to screen readers when the work begins. Required while `loading` is true. */
  @Input() loadingMessage = '';
  /** The reader confirmed. The dialog stays open until the application closes it. Carries the fields of `hwConfirmDialogContent`. */
  @Output() readonly confirmed = new EventEmitter<FormData>();
  /** @internal */ override closeOnBackdrop = false;
  protected readonly component = 'hw-confirm-dialog';
  protected readonly texts = new HwTexts(this.component);
  protected readonly titleId = injectId('hw-confirm-dialog');
  protected readonly content = contentChild(HwConfirmDialogContentDirective);
  @ViewChild('dialog', {static: true}) private readonly dialog!: ElementRef<HTMLDialogElement>;
  protected get native(): HTMLDialogElement { return this.dialog.nativeElement; }

  /** What `confirm` was called with last. It stays in view while the dialog closes. */
  private readonly asked = signal<ConfirmOptions | undefined>(undefined);
  private readonly question = createConfirmQuestion();
  private release?: () => void;
  protected get shown(): Omit<ConfirmOptions, 'finalFocus'> { return this.asked() ?? this; }
  protected get shownTone(): DialogTone { return this.shown.tone ?? 'info'; }
  protected get glyph() { return dialogGlyph(this.shown.icon, this.shownTone); }
  protected get titleLevel() { return normalizeHeadingLevel(this.shown.headingLevel, 2); }
  /** A closed dialog can wait for its first question, so its texts are asked for when it opens. */
  protected read(name: 'title' | 'description' | 'confirmLabel'): string | null { const value = this.shown[name]; return this.open ? this.texts.need(name, value) : value; }

  /** Asks with these texts in place of the inputs and waits: `true` after the confirm button, `false` after Cancel or Escape, when
   * the component goes away, and when another question comes before the answer. The dialog closes with the answer, and
   * `confirmed` is not raised. */
  confirm(options: ConfirmOptions): Promise<boolean> {
    // The dialog closes between two questions: a screen reader says a dialog when it opens, not when its text changes.
    if (this.open) this.close();
    return this.question.ask(() => { this.asked.set(options); this.openLater(); });
  }
  override show(trigger?: HTMLElement): void { if (!this.open) this.asked.set(undefined); super.show(trigger); }

  ngOnChanges(changes: SimpleChanges): void {
    this.closeOnEscape = !this.loading;
    // A state that is bound in both directions comes back with the change that confirm() has reported.
    if (changes['open'] && this.open && !this.question.open) this.asked.set(undefined);
  }
  override ngAfterViewChecked(): void {
    super.ngAfterViewChecked();
    const working = this.open && this.loading;
    if (working === (this.release !== undefined)) return;
    this.release?.(); this.release = undefined;
    if (!working || !this.isShown) return;
    this.release = holdFields(this.native);
    const message = this.texts.need('loadingMessage', this.loadingMessage, 'loading is true'); if (message) announce(message);
  }
  override ngOnDestroy(): void { super.ngOnDestroy(); this.question.answer(false); }

  protected cancel(): void { if (!this.loading) this.close(); }
  protected press(): void { if (!this.content()) this.accept(new FormData()); }
  protected submitted(event: Event): void {
    // The content can have a form of its own in a dialog in front of this one.
    if (event.target !== event.currentTarget) return;
    event.preventDefault(); this.accept(new FormData(event.currentTarget as HTMLFormElement));
  }
  private accept(data: FormData): void {
    if (this.loading) return;
    if (!this.question.open) { this.confirmed.emit(data); return; }
    this.question.answer(true); this.close();
  }
  protected override hidden(): void { this.question.answer(false); }
  protected override defaultFocus(): HTMLElement | null { return getConfirmFocus(this.native, this.shownTone); }
  protected override get focusAfter() { const asked = this.asked(); return asked ? asked.finalFocus : this.finalFocus; }
}
