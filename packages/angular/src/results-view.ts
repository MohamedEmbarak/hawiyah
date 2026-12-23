import { booleanAttribute, Component, ElementRef, EventEmitter, inject, Input, numberAttribute, Output, signal } from '@angular/core';
import { announce, prepareRemovalFocus } from '@hawiyah/core';
import type { HeadingLevel, Option } from '@hawiyah/core';
import { HwSelectComponent } from './select';
import { forwardedAriaHost } from './host-attributes';
import { injectId } from './ids';
import { HwObservedEmitter, injectIsBrowser } from './platform';
import { HwTexts } from './text';
import { normalizeHeadingLevel, prepareAdditionFocus, prepareAnnouncer } from '@hawiyah/core/internal';

export type HwResultsStatus = 'ready' | 'loading' | 'empty' | 'error';
function optionalNumber(value: number | string | null | undefined): number | undefined { return value === null || value === undefined ? undefined : numberAttribute(value); }

/** The states around a list: loading, none, failed, sorted, paged. The content and the pagination stay rendered in every
 * state and are hidden only while `status` is "empty". The application fetches, sorts and counts. Regions besides the
 * content: [hwResultsToolbar] (controls after the two selects), [hwResultsEmpty] (replaces the default empty message)
 * and [hwResultsPagination]. The host is a wrapper: aria-label, aria-labelledby and aria-describedby reach the section. */
@Component({selector: 'hw-results-view', exportAs: 'hwResultsView', standalone: true, imports: [HwSelectComponent], host: {...forwardedAriaHost, '[attr.title]': 'null'}, template: `<section class="hw-results" [attr.data-status]="status" [attr.aria-label]="ariaLabel || null" [attr.aria-labelledby]="ariaLabelledby || (ariaLabel || !heading ? null : id + '-title')" [attr.aria-describedby]="ariaDescribedby || null"><div class="hw-results-header hw-toolbar">@if (heading; as text) {@switch (level) {@case (1) {<h1 class="hw-results-title" [id]="id + '-title'" tabindex="-1">{{ text }}</h1>}@case (3) {<h3 class="hw-results-title" [id]="id + '-title'" tabindex="-1">{{ text }}</h3>}@case (4) {<h4 class="hw-results-title" [id]="id + '-title'" tabindex="-1">{{ text }}</h4>}@case (5) {<h5 class="hw-results-title" [id]="id + '-title'" tabindex="-1">{{ text }}</h5>}@case (6) {<h6 class="hw-results-title" [id]="id + '-title'" tabindex="-1">{{ text }}</h6>}@default {<h2 class="hw-results-title" [id]="id + '-title'" tabindex="-1">{{ text }}</h2>}}}<p class="hw-results-status" role="status">{{ message }}</p><div class="hw-results-controls">@if (sortName; as name) {<hw-select class="hw-results-control" [controlId]="id + '-sort'" [label]="name" [options]="sortOptions" [value]="shownSort" (valueChange)="setSort($event)" />}@if (pageSizeName; as name) {<hw-select class="hw-results-control" [controlId]="id + '-page-size'" [label]="name" [options]="pageSizes" [value]="shownPageSize" (valueChange)="setPageSize($event)" />}<ng-content select="[hwResultsToolbar]" /></div></div>@if (status === 'error') {<div class="hw-alert" data-tone="danger" role="alert"><div class="hw-alert-content"><p>{{ texts.need('errorMessage', errorMessage, 'status is "error"') }}</p>@if (hasRetryListener()) {<button type="button" class="hw-button" data-variant="secondary" data-size="md" (click)="requestRetry($event)">{{ texts.need('retryLabel', retryLabel, 'a (retried) listener is bound') }}</button>}</div></div>}@if (status === 'empty') {<ng-content select="[hwResultsEmpty]"><div class="hw-empty">@if (emptyHeading; as text) {@switch (level) {@case (1) {<h2>{{ text }}</h2>}@case (3) {<h4>{{ text }}</h4>}@case (4) {<h5>{{ text }}</h5>}@case (5) {<h6>{{ text }}</h6>}@case (6) {<h6>{{ text }}</h6>}@default {<h3>{{ text }}</h3>}}}@if (emptyDescription) {<p>{{ emptyDescription }}</p>}</div></ng-content>}<div class="hw-results-content" [attr.aria-busy]="status === 'loading' ? 'true' : null" [attr.hidden]="status === 'empty' ? '' : null"><ng-content /></div>@if (more) {<div class="hw-results-more"><button type="button" class="hw-button" data-variant="secondary" data-size="md" [attr.aria-busy]="loadingMore || null" [attr.aria-disabled]="loadingMore || null" (click)="requestMore($event)">{{ texts.need('loadMoreLabel', loadMoreLabel, 'hasMore is true') }}</button></div>}<div class="hw-results-pagination" [attr.hidden]="status === 'empty' ? '' : null"><ng-content select="[hwResultsPagination]" /></div></section>`})
export class HwResultsViewComponent {
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  /** Text of the heading, which names the section unless an aria-label or aria-labelledby does. */
  @Input({required: true}) title = '';
  /** Level of the heading, 1 to 6. The heading of the empty message is one level below it. */
  @Input() headingLevel: HeadingLevel = 2;
  @Input() status: HwResultsStatus = 'ready';
  /** Status text while `status` is "ready", with the count in it. Required then. */
  @Input() resultsMessage = '';
  /** Status text while `status` is "loading", and what a screen reader hears when `loadingMore` begins. Required then. */
  @Input() loadingMessage = '';
  /** Heading of the empty message, also announced while `status` is "empty". Required then. */
  @Input() emptyTitle = '';
  @Input() emptyDescription = '';
  /** Text of the alert while `status` is "error". Required then. */
  @Input() errorMessage = '';
  /** Text of the button rendered in the alert while a (retried) listener is bound. Required then. */
  @Input() retryLabel = '';
  /** Visible label of the sort select, which is rendered when `sortOptions` has entries. */
  @Input() sortLabel = '';
  @Input() sortOptions: readonly Option[] = [];
  /** Without a value the first option that is not disabled is shown. */
  @Input() sort = '';
  @Output() readonly sortChange = new EventEmitter<string>();
  /** Visible label of the page size select, which is rendered when `pageSizeOptions` has entries. */
  @Input() pageSizeLabel = '';
  @Input() set pageSizeOptions(sizes: readonly number[]) { this.sizes = sizes; this.setPageSizes(); }
  get pageSizeOptions(): readonly number[] { return this.sizes; }
  /** Text of a page size in the select, for example in Arabic-Indic digits. Else the number in Latin digits. */
  @Input() set formatPageSize(format: (pageSize: number) => string) { this.format = format; this.setPageSizes(); }
  get formatPageSize(): (pageSize: number) => string { return this.format; }
  /** Without a value the first option is shown. */
  @Input({transform: optionalNumber}) pageSize?: number;
  @Output() readonly pageSizeChange = new EventEmitter<number>();
  /** The content does not show all results yet: while a (moreRequested) listener is bound a button stands below it, when
   * `status` is "ready". Use this or a pagination, not both. */
  @Input({transform: booleanAttribute}) hasMore = false;
  /** More results are on their way. The button is busy and a press on it does nothing; the results shown stay as they are. */
  @Input({transform: booleanAttribute}) loadingMore = false;
  /** Text of the button. Required with `hasMore`. */
  @Input() loadMoreLabel = '';
  protected readonly hasMoreListener = signal(false);
  /** Adds results at the end of the content and counts them in `resultsMessage`. The focus goes to the first new control. */
  @Output() readonly moreRequested: EventEmitter<void> = new HwObservedEmitter<void>(observed => this.hasMoreListener.set(observed));
  protected readonly hasRetryListener = signal(false);
  @Output() readonly retried: EventEmitter<void> = new HwObservedEmitter<void>(observed => this.hasRetryListener.set(observed));
  protected readonly texts = new HwTexts('hw-results-view');
  private readonly generatedId = injectId('hw-results');
  protected pageSizes: readonly Option[] = [];
  private sizes: readonly number[] = [];
  private format: (pageSize: number) => string = String;
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  /** An id on the host stays there and gives the parts theirs, so that a page can name them. */
  protected get id(): string { return this.host.id || this.generatedId; }
  private readonly browser = injectIsBrowser();
  private afterRetry?: () => void;
  private wasMore = false;
  private wasLoadingMore = false;

  /** Focuses the heading: call it after a page change. */
  focus(options?: FocusOptions): void { this.titleElement?.focus(options); }
  private get titleElement(): HTMLElement | null { return this.host.querySelector(':scope > section > .hw-results-header > .hw-results-title'); }
  protected get level(): number { return normalizeHeadingLevel(this.headingLevel, 2); }
  protected get heading(): string | null { return this.texts.need('title', this.title); }
  protected get emptyHeading(): string | null { return this.texts.need('emptyTitle', this.emptyTitle, 'status is "empty"'); }
  // The alert announces an error itself.
  protected get message(): string | null {
    if (this.status === 'ready') return this.texts.need('resultsMessage', this.resultsMessage, 'status is "ready"');
    if (this.status === 'loading') return this.texts.need('loadingMessage', this.loadingMessage, 'status is "loading"');
    return this.status === 'empty' ? this.emptyHeading : null;
  }
  protected get sortName(): string | null { return this.sortOptions.length ? this.texts.need('sortLabel', this.sortLabel, 'sortOptions is given') : null; }
  protected get pageSizeName(): string | null { return this.pageSizes.length ? this.texts.need('pageSizeLabel', this.pageSizeLabel, 'pageSizeOptions is given') : null; }
  // A value that no option carries shows the first option.
  protected get shownSort(): string { return this.sortOptions.some(option => option.value === this.sort) ? this.sort : this.sortOptions.find(option => !option.disabled)?.value ?? ''; }
  protected get shownPageSize(): string { return String(this.pageSize !== undefined && this.sizes.includes(this.pageSize) ? this.pageSize : this.sizes[0]); }
  private setPageSizes(): void { this.pageSizes = this.sizes.map(size => ({value: String(size), label: this.format(size)})); }
  protected setSort(sort: string): void { if (sort === this.shownSort) return; this.sort = sort; this.sortChange.emit(sort); }
  protected setPageSize(value: string): void { if (value === this.shownPageSize) return; this.pageSize = Number(value); this.pageSizeChange.emit(this.pageSize); }
  // A retry usually leads to "loading", which removes the button that has focus.
  protected requestRetry(event: Event): void {
    this.afterRetry = prepareRemovalFocus(this.section, event.currentTarget as HTMLElement, {item: ':scope > .hw-alert', control: 'button', fallback: this.titleElement});
    this.retried.emit();
  }
  private get section(): HTMLElement { return this.host.querySelector<HTMLElement>(':scope > .hw-results')!; }
  protected get more(): boolean { return this.status === 'ready' && this.hasMore && this.hasMoreListener(); }
  protected requestMore(event: MouseEvent): void {
    if (this.loadingMore) return;
    const { section } = this, content = section.querySelector<HTMLElement>(':scope > .hw-results-content')!;
    prepareAdditionFocus(section, event.currentTarget as HTMLElement, {content, scroll: event.detail === 0, item: ':scope > .hw-results-more', control: 'button', fallback: this.titleElement});
    this.moreRequested.emit();
  }
  ngAfterViewChecked(): void {
    const retried = this.afterRetry; if (retried && this.status !== 'error') { this.afterRetry = undefined; retried(); }
    if (!this.browser) return;
    const { more } = this, loadingMore = more && this.loadingMore;
    if (more && !this.wasMore) prepareAnnouncer();
    // Heard only: the ring in the button shows it, and the status keeps the count.
    if (loadingMore && !this.wasLoadingMore) { const message = this.texts.need('loadingMessage', this.loadingMessage, 'loadingMore is true'); if (message) announce(message); }
    this.wasMore = more; this.wasLoadingMore = loadingMore;
  }
}
