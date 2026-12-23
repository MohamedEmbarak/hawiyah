import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import type { AfterViewChecked, AfterViewInit, OnChanges, OnDestroy } from '@angular/core';
import { focusCurrentPage, getPaginationJump, getPaginationView, isPlainClick, normalizePaginationPage, placeGapMenus } from '@hawiyah/core/internal';
import type { PaginationView } from '@hawiyah/core/internal';
import { observeAngularFieldPresence } from './field-presence';
import { preventDefault } from './platform';
import { HwNamedRoot } from './root-name';
import { HwTexts } from './text';

// The parts of the template that a page control has as a link and as a button. A link that leads to no page keeps its place
// in the tab order, so that the focus stays on it.
const link = `[attr.href]="to" [attr.role]="to ? null : 'link'" [attr.aria-disabled]="to ? null : 'true'" [attr.tabindex]="to ? null : 0"`;
const arrow = `class="hw-button hw-pagination-arrow" data-variant="ghost" [attr.data-hw-previous]="by < 0 ? '' : null" [attr.data-hw-next]="by > 0 ? '' : null" [attr.aria-label]="showArrowLabels ? null : name"`;
const words = `@if (showArrowLabels && name) {<span class="hw-pagination-arrow-label">{{ name }}</span>}`;
const number = `class="hw-button hw-pagination-item" data-variant="ghost" [attr.data-hw-page]="page" [attr.aria-label]="texts.call('getPageLabel', getPageLabel, [page])" [attr.aria-current]="page === view.current ? 'page' : null"`;
const go = `class="hw-button" data-variant="secondary" data-hw-jump-submit (click)="jump($event, field, item)"`;

@Component({
  selector: 'hw-pagination', exportAs: 'hwPagination', standalone: true, imports: [NgTemplateOutlet],
  template: `@let view = shown; @let status = texts.own('getStatusLabel', getStatusLabel, [view.current, view.total]);
<ng-template #arrowControl let-by let-name="name">@if (getPageHref) {@let to = address(view.current + by, view.last);<a ${arrow} ${link} [attr.rel]="to ? by < 0 ? 'prev' : 'next' : null">${words}</a>} @else {<button ${arrow} type="button" [disabled]="disabled" [attr.aria-disabled]="!disabled && view.current === (by < 0 ? 1 : view.last) ? 'true' : null" (click)="select(view.current + by)">${words}</button>}</ng-template>
<ng-template #pageControl let-page let-inGap="inGap">@if (getPageHref) {@let to = address(page, view.last);<a ${number} ${link} (click)="inGap && choose($event, page)">{{ formatPage(page) }}</a>} @else {<button ${number} type="button" [disabled]="disabled" (click)="inGap ? choose($event, page) : select(page)">{{ formatPage(page) }}</button>}</ng-template>
<nav #root class="hw-pagination" [attr.aria-label]="rootName" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby" [attr.data-disabled]="disabled || null" [attr.data-display]="status ? display : null" [hidden]="hideOnSinglePage && view.last === 1" (keydown)="key($event)" (click)="guardClick($event)">
<ng-container [ngTemplateOutlet]="arrowControl" [ngTemplateOutletContext]="{ $implicit: -1, name: texts.need('previousLabel', previousLabel) }" />
@if (status) {<span class="hw-pagination-status">{{ status }}</span>}
@for (item of entriesOf(view); track item.page || -item.start) {
  @if (item.page) {<ng-container [ngTemplateOutlet]="pageControl" [ngTemplateOutletContext]="{ $implicit: item.page }" />}
  @else if (disabled) {<span class="hw-pagination-ellipsis" aria-hidden="true">…</span>}
  @else {<details class="hw-pagination-gap" (toggle)="toggled($event)"><summary class="hw-pagination-gap-trigger" [attr.aria-label]="texts.call('getGapLabel', getGapLabel, [item.start, item.end])">…</summary><div class="hw-pagination-menu">
    @if (item.end - item.start < 100) {@for (page of gapPages(item); track page) {<ng-container [ngTemplateOutlet]="pageControl" [ngTemplateOutletContext]="{ $implicit: page, inGap: true }" />}}
    @else {<div class="hw-pagination-jump"><label class="hw-label">{{ texts.need('jumpLabel', jumpLabel) }}<input #field class="hw-input" data-hw-jump-input data-hw-filled="true" form="" type="number" inputmode="numeric" required [min]="item.start" [max]="item.end" step="1" [value]="item.start" [attr.aria-invalid]="tried.has(item.start) && !jumpPage(field.value, item) ? 'true' : null" (input)="0" (keydown.enter)="enter($event)"></label>
      @if (getPageHref) {@let to = address(jumpPage(field.value, item), view.last);<a ${go} ${link}>{{ texts.need('goLabel', goLabel) }}</a>} @else {<button ${go} type="button">{{ texts.need('goLabel', goLabel) }}</button>}</div>}
  </div></details>}
}
@if (view.more) {<span class="hw-pagination-ellipsis" aria-hidden="true">…</span>}
<ng-container [ngTemplateOutlet]="arrowControl" [ngTemplateOutletContext]="{ $implicit: 1, name: texts.need('nextLabel', nextLabel) }" />
</nav>`,
})
export class HwPaginationComponent extends HwNamedRoot implements AfterViewInit, AfterViewChecked, OnChanges, OnDestroy {
  constructor() { super(); observeAngularFieldPresence(); }
  @Input() page = 1;
  /** The number of pages. It may be left out where `hasNextPage` is given. */
  @Input() totalPages?: number;
  /** Whether another page follows, while the number of pages is not known. */
  @Input({ transform: (value: unknown) => value == null ? undefined : booleanAttribute(value) }) hasNextPage?: boolean;
  /** Makes the pages links to these addresses. `page` is then what the application read from the address, and the browser or
   * its router goes to the page: `pageChange` emits nothing. */
  @Input() getPageHref?: string | ((page: number) => string);
  @Input() previousLabel = '';
  @Input() nextLabel = '';
  /** Shows `previousLabel` and `nextLabel` beside the arrows. */
  @Input({ transform: booleanAttribute }) showArrowLabels = false;
  /** Accessible name of a page button. */
  @Input() getPageLabel?: string | ((page: number) => string);
  @Input() formatPage: (page: number) => string = String;
  /** Where the reader is, such as "Page 2 of 12". It stands in place of the numbers on a narrow page. `total` is undefined
   * while it is not known. */
  @Input() getStatusLabel?: string | ((page: number, total: number | undefined) => string);
  /** With `getStatusLabel`: `compact` shows it in place of the numbers at every width. */
  @Input() display: 'responsive' | 'compact' = 'responsive';
  @Input() siblingCount = 1;
  @Input({ transform: booleanAttribute }) disabled = false;
  @Input({ transform: booleanAttribute }) hideOnSinglePage = false;
  /** Accessible name of a gap disclosure; start and end are the first and last hidden page. */
  @Input() getGapLabel?: string | ((start: number, end: number) => string);
  /** Label of the page-number input inside a long gap. */
  @Input() jumpLabel = '';
  /** Text of the button that submits the page number. */
  @Input() goLabel = '';
  protected readonly texts = new HwTexts('hw-pagination');
  @Output() readonly pageChange = new EventEmitter<number>();
  @ViewChild('root') private root?: ElementRef<HTMLElement>;
  private pendingFocus?: number;
  private ancestorObserver?: MutationObserver;
  private stopMenus?: () => void;
  /** The long gaps, by their first page, whose field was sent with something else than a page of theirs. */
  protected readonly tried = new Set<number>();
  private outside = (event: Event) => { if (this.root && !this.root.nativeElement.contains(event.target as Node)) this.close(); };
  protected get shown(): PaginationView { return getPaginationView('hw-pagination', this.page, this.totalPages, this.hasNextPage, this.siblingCount); }
  protected entriesOf({ items }: PaginationView) { return items.map(item => typeof item === 'number' ? { page: item, start: 0, end: 0 } : { page: 0, ...item }); }
  protected gapPages(item: { start: number; end: number }): number[] { return Array.from({ length: item.end - item.start + 1 }, (_, index) => item.start + index); }
  protected address(page: number | undefined, last: number): string | null { return !this.disabled && page && page <= last ? this.texts.own('getPageHref', this.getPageHref, [page]) : null; }
  private close(except?: HTMLDetailsElement) { this.root?.nativeElement.querySelectorAll<HTMLDetailsElement>('.hw-pagination-gap[open]').forEach(details => { if (details !== except) details.open = false; }); }
  /** A fieldset that is off takes the buttons with it. A link has no such state and stays. */
  private blocked() { return this.disabled || !!this.root?.nativeElement.querySelector(':scope > [data-hw-page]')?.matches(':disabled'); }
  private syncInherited() {
    const unavailable = this.blocked();
    this.root?.nativeElement.querySelectorAll<HTMLElement>('.hw-pagination-gap > summary').forEach(summary => {
      if (unavailable) { summary.setAttribute('aria-disabled', 'true'); summary.tabIndex = -1; }
      else { summary.removeAttribute('aria-disabled'); summary.removeAttribute('tabindex'); }
    });
    if (unavailable) this.close();
  }
  ngAfterViewInit() {
    const node = this.root?.nativeElement; if (!node) return;
    node.ownerDocument.addEventListener('click', this.outside); this.stopMenus = placeGapMenus(node);
    const Observer = node.ownerDocument.defaultView?.MutationObserver;
    this.ancestorObserver = Observer ? new Observer(() => this.syncInherited()) : undefined;
    for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) if (ancestor.tagName === 'FIELDSET') this.ancestorObserver?.observe(ancestor, { attributes: true, attributeFilter: ['disabled'] });
    this.syncInherited();
  }
  ngOnDestroy() { this.root?.nativeElement.ownerDocument.removeEventListener('click', this.outside); this.stopMenus?.(); this.ancestorObserver?.disconnect(); }
  ngOnChanges() { this.close(); if (this.pendingFocus !== this.shown.current) this.pendingFocus = undefined; }
  ngAfterViewChecked() {
    this.syncInherited();
    if (!this.root || this.pendingFocus !== this.shown.current) return;
    this.pendingFocus = undefined; focusCurrentPage(this.root.nativeElement);
  }
  protected guardClick(event: MouseEvent) { if (this.blocked()) { preventDefault(event); event.stopPropagation(); this.syncInherited(); } }
  protected toggled(event: Event) { const details = event.currentTarget as HTMLDetailsElement; if (this.blocked()) this.syncInherited(); else if (details.open) this.close(details); }
  protected key(event: KeyboardEvent) {
    if (this.blocked() && ['Enter', ' '].includes(event.key)) { preventDefault(event); this.syncInherited(); return; }
    if (event.defaultPrevented || event.key !== 'Escape') return;
    const details = (event.target as HTMLElement).closest<HTMLDetailsElement>('.hw-pagination-gap[open]');
    if (details) { preventDefault(event); details.open = false; details.querySelector<HTMLElement>('summary')?.focus(); }
  }
  protected select(page: number, gap?: HTMLDetailsElement | null): void {
    if (this.blocked()) return;
    const { current, last } = this.shown, next = normalizePaginationPage(page, last); this.close();
    if (gap) { gap.querySelector<HTMLElement>('summary')?.focus(); this.pendingFocus = next === current ? undefined : next; }
    if (next !== current) { this.page = next; this.pageChange.emit(next); }
  }
  /** A page chosen in a gap: selected at once, or shown later by the router that follows the link. */
  protected choose(event: Event, page: number) { if (!this.getPageHref) this.select(page, (event.currentTarget as HTMLElement).closest('details')); else if (isPlainClick(event as MouseEvent)) this.pendingFocus = page; }
  protected jumpPage(text: string, item: { start: number; end: number }): number | undefined { return getPaginationJump(text, item); }
  protected jump(event: Event, field: HTMLInputElement, item: { start: number; end: number }) {
    const page = getPaginationJump(field.value, item);
    if (!page) { preventDefault(event); this.tried.add(item.start); field.reportValidity(); return; }
    // From the field: a browser that restores a form sends no event for the value.
    const address = this.address(page, this.shown.last); if (address) (event.currentTarget as HTMLElement).setAttribute('href', address);
    this.choose(event, page);
  }
  protected enter(event: Event) { preventDefault(event); (event.currentTarget as HTMLElement).closest('.hw-pagination-jump')?.querySelector<HTMLElement>('[data-hw-jump-submit]')?.click(); }
}
