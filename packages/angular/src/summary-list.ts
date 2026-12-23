import { NgTemplateOutlet } from '@angular/common';
import { AfterViewChecked, Component, DoCheck, ElementRef, EventEmitter, inject, Input, Output, TemplateRef, signal } from '@angular/core';
import type { SummaryListAction, SummaryListActionEvent, SummaryListItem } from '@hawiyah/core';
import { checkDistinctName, checkLabelInName, getSummaryListActions, hasText, prepareSummaryListFocus } from '@hawiyah/core/internal';
import { forwardedAriaHost } from './host-attributes';
import { injectId } from './ids';
import { HwObservedEmitter } from './platform';
import { HwTexts } from './text';
import { normalizeHeadingLevel } from '@hawiyah/core/internal';

export type HwSummaryListAction = SummaryListAction;
export type HwSummaryListActionEvent = SummaryListActionEvent;
export type HwSummaryListItem = SummaryListItem;

/** The answers a reader checks before submitting, each with the links or buttons that change it. */
@Component({
  selector: 'hw-summary-list', exportAs: 'hwSummaryList', standalone: true, imports: [NgTemplateOutlet], host: forwardedAriaHost,
  template: `<dl class="hw-summary-list" [attr.tabindex]="hasActionListener() ? -1 : null" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">@for (item of items; track item.id; let index = $index) {<div class="hw-summary-row"><dt class="hw-summary-term">{{ item.term }}</dt>@if (hasText(item.value)) {<dd class="hw-summary-value">@if (itemTemplate) {<ng-container [ngTemplateOutlet]="itemTemplate" [ngTemplateOutletContext]="{$implicit: item, index: index}" />} @else {<bdi>{{ item.value }}</bdi>}</dd>} @else {<dd class="hw-summary-value" data-missing="true">{{ texts.need('missingMessage', missingMessage, 'an item has no value') }}</dd>}@if (actionsOf(item); as actions) {<dd class="hw-summary-actions">@for (action of actions; track action.value) {@if (action.href != null) {<a class="hw-link" [attr.href]="action.href" [attr.aria-label]="actionName(action, item)">{{ action.label }}</a>} @else {<button type="button" class="hw-button" data-variant="link" [attr.data-hw-action]="action.value" [attr.aria-label]="actionName(action, item)" (click)="activate(item, action, $event)">{{ action.label }}</button>}}</dd>}</div>}</dl>`,
})
export class HwSummaryListComponent implements DoCheck, AfterViewChecked {
  /** Written on the host, these reach the dl; the host keeps none of them. */
  @Input({ alias: 'aria-label' }) ariaLabel: string | null = null;
  @Input({ alias: 'aria-labelledby' }) ariaLabelledby: string | null = null;
  @Input({ alias: 'aria-describedby' }) ariaDescribedby: string | null = null;
  /** The answers. `id` keys the row, so two items may not share one. */
  @Input({ required: true }) items: readonly HwSummaryListItem[] = [];
  /** Text in place of an answer that has no value. */
  @Input() missingMessage = '';
  /** The full accessible name of an action; it contains the visible label and names the row. Required when an item has actions. */
  @Input() getActionLabel?: string | ((action: HwSummaryListAction, item: HwSummaryListItem) => string);
  /** Shows the value of every item that has one, with the context {$implicit: item, index}. It is not wrapped in bdi. */
  @Input() itemTemplate?: TemplateRef<{ $implicit: HwSummaryListItem; index: number }>;
  protected readonly hasActionListener = signal(false);
  /** An action without href is a button that is rendered while a listener is bound. When the application removes the row in
   * response, focus moves to the same action of the next row, else of the previous one, else to the list. */
  @Output() readonly action: EventEmitter<HwSummaryListActionEvent> = new HwObservedEmitter<HwSummaryListActionEvent>(observed => this.hasActionListener.set(observed));
  protected readonly texts = new HwTexts('hw-summary-list');
  protected readonly hasText = hasText;
  /** The actions of a row, or null, which renders no region. */
  protected actionsOf(item: HwSummaryListItem): HwSummaryListAction[] | null {
    const actions = getSummaryListActions(item.actions, this.hasActionListener());
    return actions.length ? actions : null;
  }
  private restoreFocus?: () => void;
  protected activate(item: HwSummaryListItem, action: HwSummaryListAction, event: Event): void {
    this.restoreFocus = prepareSummaryListFocus(event.currentTarget as HTMLElement);
    this.action.emit({ item: item.id, action: action.value });
  }
  ngAfterViewChecked(): void { this.restoreFocus?.(); }
  private readonly names = new Map<string, unknown>();
  ngDoCheck(): void { this.names.clear(); }
  protected actionName(action: HwSummaryListAction, item: HwSummaryListItem): string | null {
    const name = this.texts.call('getActionLabel', this.getActionLabel, [action, item], 'an item has actions');
    if (name) { checkLabelInName('hw-summary-list', 'getActionLabel', action.label, name); checkDistinctName('hw-summary-list', 'getActionLabel', this.names, item.id, name); }
    return name;
  }
}

/** Groups the answers of one step under a heading, which names the section unless an aria-label or aria-labelledby is
 * written on the host. Content marked hwSummaryCardActions renders beside the heading; the stylesheet hides that region
 * while nothing is projected. */
@Component({
  selector: 'hw-summary-card', exportAs: 'hwSummaryCard', standalone: true, host: { ...forwardedAriaHost, '[attr.title]': 'null' },
  template: `<section class="hw-card hw-summary-card" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby ?? (!ariaLabel && hasText(title) ? titleId : null)" [attr.aria-describedby]="ariaDescribedby"><div class="hw-summary-card-header">@if (texts.need('title', title); as text) {@switch (titleLevel) {@case (1) {<h1 class="hw-summary-card-title" [id]="titleId">{{ text }}</h1>}@case (2) {<h2 class="hw-summary-card-title" [id]="titleId">{{ text }}</h2>}@case (4) {<h4 class="hw-summary-card-title" [id]="titleId">{{ text }}</h4>}@case (5) {<h5 class="hw-summary-card-title" [id]="titleId">{{ text }}</h5>}@case (6) {<h6 class="hw-summary-card-title" [id]="titleId">{{ text }}</h6>}@default {<h3 class="hw-summary-card-title" [id]="titleId">{{ text }}</h3>}}}<div class="hw-summary-card-actions"><ng-content select="[hwSummaryCardActions]" /></div></div><ng-content /></section>`,
})
export class HwSummaryCardComponent {
  /** Written on the host, these reach the section; the host keeps none of them. */
  @Input({ alias: 'aria-label' }) ariaLabel: string | null = null;
  @Input({ alias: 'aria-labelledby' }) ariaLabelledby: string | null = null;
  @Input({ alias: 'aria-describedby' }) ariaDescribedby: string | null = null;
  /** Heading of the card and name of its region. */
  @Input({ required: true }) title = '';
  @Input() headingLevel: 1 | 2 | 3 | 4 | 5 | 6 = 3;
  protected get titleLevel() { return normalizeHeadingLevel(this.headingLevel, 3); }
  protected readonly texts = new HwTexts('hw-summary-card');
  protected readonly hasText = hasText;
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly generatedId = injectId('hw-summary-card');
  /** An id on the host stays there and gives the heading its own, so that a page can name it. */
  protected get titleId(): string { return `${this.host.id || this.generatedId}-title`; }
}
