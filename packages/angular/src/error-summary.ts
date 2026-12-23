import { afterEveryRender, booleanAttribute, Component, ElementRef, inject, Input, type DoCheck } from '@angular/core';
import { focusErrorTarget, type ErrorSummaryItem, type HeadingLevel } from '@hawiyah/core';
import { cancelMissingErrorLink, focusErrorSummary, getErrorSummaryEntries, getFragmentHref, hasText, normalizeHeadingLevel } from '@hawiyah/core/internal';
import { bindAngularFragmentLinks } from './fragment-links';
import { headingTemplate } from './heading-template';
import { injectHostAttribute } from './host-attributes';
import { injectId } from './ids';
import { HwTexts } from './text';

export type HwErrorSummaryItem = ErrorSummaryItem;

/** Lists what is wrong in a form and leads to each field. The application builds `items` and empties it. The host is the
 * root: it is hidden while there is nothing to list, and an aria-label or aria-labelledby the application writes on it
 * replaces the reference to the heading. Projected content is shown between the title and the list. */
@Component({selector: 'hw-error-summary', exportAs: 'hwErrorSummary', standalone: true, host: {class: 'hw-error-summary', role: 'group', tabindex: '-1', '[attr.title]': 'null', '[attr.hidden]': "shown.length ? null : ''"}, template: `@if (shown.length) {@if (texts.need('title', title); as text) {${headingTemplate('titleLevel', '{{ text }}', ' class="hw-error-summary-title" [id]="titleId"')}}<ng-content /><ul class="hw-error-summary-list" (click)="missing($event)">@for (item of shown; track item.key) {<li><a class="hw-link" [attr.href]="href(item.fieldId)">{{ item.message }}</a></li>}</ul>}`})
export class HwErrorSummaryComponent implements DoCheck {
  protected readonly texts = new HwTexts('hw-error-summary');
  /** Heading and accessible name of the summary. */
  @Input({required: true}) title = '';
  /** One link per error. */
  @Input({required: true}) items: readonly HwErrorSummaryItem[] = [];
  @Input() headingLevel: HeadingLevel = 2;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 2); }
  /** Moves focus to the summary when `items` goes from none to some. */
  @Input({transform: booleanAttribute}) autoFocus = true;
  protected shown: ReturnType<typeof getErrorSummaryEntries> = [];
  protected titleId = '';
  protected readonly href = getFragmentHref;
  // The listener of the list runs after the one bindFragmentLink adds to the link itself.
  protected readonly missing = cancelMissingErrorLink;
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly generatedId = injectId('hw-error-summary');
  private readonly labelledby = injectHostAttribute('aria-labelledby');
  private written: string | null = null;
  private filled = false;
  constructor() {
    bindAngularFragmentLinks('.hw-error-summary-list a', () => ({ navigate: (_id, element) => focusErrorTarget(element) }));
    afterEveryRender(() => {
      const appeared = !this.filled && this.shown.length > 0;
      this.filled = this.shown.length > 0;
      if (appeared && this.autoFocus) this.focus();
    });
  }
  // The reference to the heading is written unless the application named the host. It is told apart from a name of the
  // application by its value: what was written last, or, after hydration, what the server wrote.
  ngDoCheck(): void {
    this.shown = getErrorSummaryEntries(this.items.filter(item => this.texts.has('message', item.message)));
    this.titleId = `${this.host.getAttribute('id') || this.generatedId}-title`;
    const labelledby = this.host.getAttribute('aria-labelledby');
    const named = !!this.host.getAttribute('aria-label')?.trim() || (!!labelledby?.trim() && labelledby !== this.written && labelledby !== this.titleId);
    this.written = named || !this.shown.length || !hasText(this.title) ? null : this.titleId;
    this.labelledby.set(this.written);
  }
  /** For a repeated failed submission with the same errors. Shows the summary from its title on. */
  focus(options?: FocusOptions): void { focusErrorSummary(this.host, options); }
}
