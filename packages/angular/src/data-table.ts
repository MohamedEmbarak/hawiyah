import { afterNextRender, booleanAttribute, Component, DestroyRef, EventEmitter, inject, Input, Output, TemplateRef } from '@angular/core';
import type { OnInit } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { announce, observeFormReset, sameValue } from '@hawiyah/core';
import type { FormResetObserver } from '@hawiyah/core';
import { checkTableRowKey, createSortReport, getNextSortDirection, getSelectAllState, getSortIcon, getTableRowOptions, getTableSortValue, observeReadonlyChoice, observeTableBulk, prepareAnnouncer, toggleAllOptions, toggleOption } from '@hawiyah/core/internal';
import type { SortDirection } from '@hawiyah/core/internal';
import { HwIconComponent } from './icon';
import { HwTexts } from './text';
import { HwTableFrame, HwTableRowDirective } from './table-frame';
import type { HwTableColumn, HwTableEntry, HwTableRow } from './table-frame';
import { tableTemplate } from './table-templates';

export type HwDataTableRow = HwTableRow;
/** `label` is the plain heading of the column and the text of its sort button. */
export interface HwDataTableColumn<Row = HwDataTableRow> extends HwTableColumn<Row> {
  sortable?: boolean;
  /** What the column sorts by in place of the value under `key`. `null`, `undefined` and an invalid date stand last in both directions. */
  sortValue?(row: Row): string | number | Date | null | undefined;
  /** The direction of the first activation. Default `ascending`. */
  sortStart?: 'ascending' | 'descending';
}
/** The two states of a sort in one value. */
export interface HwDataTableSort { sortKey: string; sortDirection: 'ascending' | 'descending' }
/** What the template of the bar for chosen rows receives. `allSelected`: every available row of `rows` is chosen. */
export interface HwDataTableSelection { selectedKeys: readonly string[]; allSelected: boolean; clear: () => void }

/** A table that sorts its rows, lets the reader choose rows and opens their details. Regions besides the table:
 * [hwDataTableToolbar] with controls above it, [hwDataTableFooter] with what stands below it, such as an hw-pagination. */
@Component({selector: 'hw-data-table', exportAs: 'hwDataTable', standalone: true, imports: [HwIconComponent, NgTemplateOutlet, HwTableRowDirective], template: `<div class="hw-data-table"><div class="hw-table-toolbar"><div class="hw-table-tools hw-toolbar"><ng-content select="[hwDataTableToolbar]" /></div>@if (bulk) {<div class="hw-table-bulk" [attr.data-active]="selectedKeys.length ? 'true' : null"><p class="hw-table-selected" role="status">{{ selectedMessage }}</p>@if (bulkActionsTemplate && selectedKeys.length) {<div class="hw-table-bulk-actions"><ng-container [ngTemplateOutlet]="bulkActionsTemplate" [ngTemplateOutletContext]="{$implicit: selectedKeys, selectedKeys: selectedKeys, allSelected: chosenRows === 'all', clear: clear}" /></div>}</div>}</div>${tableTemplate(true)}<div class="hw-table-footer"><ng-content select="[hwDataTableFooter]" /></div>@for (key of otherKeys; track key) {<input type="hidden" [attr.name]="selectionName" [value]="key">}</div>`})
export class HwDataTableComponent<Row extends object = HwDataTableRow> extends HwTableFrame<Row> implements OnInit {
  /** Name of the table and of its scrolling area. Required, unless `captionTemplate` or aria-label names the table. */
  @Input() caption = '';
  @Input() columns: readonly HwDataTableColumn<Row>[] = [];
  @Input() rows: readonly Row[] = [];
  /** BCP 47 tag used to collate text when a column is sorted. Required, here or in provideHawiyah, unless a server sorts. There is no default: without it the rows keep their source order. */
  @Input() locale = '';
  /** The sort is two states: the key of a column, '' for none, and the direction. */
  @Input() sortKey = '';
  @Input() sortDirection: 'ascending' | 'descending' = 'ascending';
  @Output() readonly sortKeyChange = new EventEmitter<string>();
  @Output() readonly sortDirectionChange = new EventEmitter<'ascending' | 'descending'>();
  /** Once for each activation of a sort button, after the two states: the place for a request to a server. */
  @Output() readonly sorted = new EventEmitter<HwDataTableSort>();
  /** `server`: the rows stay in the order in which they are given. */
  @Input() sortMode: 'client' | 'server' = 'client';
  /** Optional accessible name of a sort button; direction is the order the button will apply. Without it the button is named by the column label and aria-sort carries the state. */
  @Input() getSortLabel?: string | ((column: HwDataTableColumn<Row>, direction: 'ascending' | 'descending') => string);
  /** Said to screen readers once after each sort by the reader, when the rows stand in the new order. */
  @Input() getSortMessage?: string | ((column: HwDataTableColumn<Row>, direction: 'ascending' | 'descending') => string);
  /** For screen readers, at the end of the caption: that the headings of the columns sort the table. */
  @Input() sortHint = '';
  /** Said to screen readers when `loading` begins. Leave it out inside an hw-results-view, which says it itself. */
  @Input() loadingMessage = '';
  /** Rows that the reader chooses, with boxes or with radios. Absent: none. */
  @Input() selectionMode?: 'single' | 'multiple';
  /** The keys of the chosen rows, also of rows on other pages. With `single` one at most. */
  @Input() selectedKeys: readonly string[] = [];
  @Output() readonly selectedKeysChange = new EventEmitter<string[]>();
  /** Name of the box that chooses all rows. Required with `multiple`. */
  @Input() selectAllLabel = '';
  /** Hidden text above the radios. Required with `single`. */
  @Input() selectionLabel = '';
  /** Name of the box or the radio of a row, such as "Choose request 1042" or "Choose request {id}". Required with `selectionMode`. */
  @Input() getRowSelectionLabel?: string | ((row: Row) => string);
  @Input() isRowSelectable?: (row: Row) => boolean;
  /** Why a row cannot be chosen. It is printed in the row header cell, and the box stays a tab stop that says it. */
  @Input() getRowDisabledReason?: (row: Row) => string | undefined;
  /** Submits the choice with a form: each chosen key under this name. */
  @Input() selectionName = '';
  /** With `single` in a form: the browser asks for a choice. */
  @Input({transform: booleanAttribute}) selectionRequired = false;
  /** The text with the number of chosen rows. Required with `bulkActionsTemplate`. */
  @Input() getSelectedMessage?: string | ((count: number) => string);
  /** Actions for the chosen rows, shown while there is at least one. */
  @Input() bulkActionsTemplate?: TemplateRef<{$implicit: readonly string[]} & HwDataTableSelection>;
  /** The keys of the rows whose details are open. */
  @Input() expandedKeys: readonly string[] = [];
  @Output() readonly expandedKeysChange = new EventEmitter<string[]>();
  /** Details below a row, which a button at the start of the row opens. */
  @Input() rowDetailsTemplate?: TemplateRef<{$implicit: Row; index: number}>;
  @Input() isRowExpandable?: (row: Row) => boolean;
  /** Name of the button that opens the details, the same in both states. Required with `rowDetailsTemplate`. */
  @Input() getRowDetailsLabel?: string | ((row: Row) => string);
  /** Hidden text above these buttons. Required with `rowDetailsTemplate`, unless `expandAllLabel` is given. */
  @Input() rowDetailsLabel = '';
  /** Name of a button in the header that opens and closes the details of all rows. */
  @Input() expandAllLabel = '';

  protected readonly component = 'hw-data-table';
  protected readonly texts = new HwTexts('hw-data-table');
  private readonly report = createSortReport();
  private initialKeys: readonly string[] = [];
  private bulkObserver?: ReturnType<typeof observeTableBulk>;
  private guards: ReturnType<typeof observeReadonlyChoice>[] = [];
  private wasLoading = false;
  constructor() {
    super();
    if (!this.browser) return;
    let reset: FormResetObserver | undefined;
    afterNextRender(() => {
      if (this.getSortMessage || this.loadingMessage) prepareAnnouncer();
      reset = observeFormReset(this.table!.nativeElement, () => { if (this.selectionMode) { this.select(this.initialKeys); this.showSelection(); } });
    });
    inject(DestroyRef).onDestroy(() => { reset?.destroy(); this.bulkObserver?.destroy(); this.release(); });
  }
  /** The keys held after the first inputs are what a native reset restores. */
  ngOnInit(): void { this.initialKeys = [...this.selectedKeys]; }
  override ngDoCheck(): void {
    super.ngDoCheck();
    if (this.selectionMode) checkTableRowKey(this.component, this.rowKey, 'selectionMode is given');
    if (this.rowDetailsTemplate) checkTableRowKey(this.component, this.rowKey, 'rowDetailsTemplate is given');
  }
  override ngAfterViewChecked(): void {
    super.ngAfterViewChecked();
    if (!this.browser) return;
    const root = this.table!.nativeElement.closest<HTMLElement>('.hw-data-table')!;
    if (this.selectionMode === 'multiple') this.bulkObserver ??= observeTableBulk(root); else { this.bulkObserver?.destroy(); this.bulkObserver = undefined; }
    this.bulkObserver?.settle();
    // An application that keeps its value changes no binding, so the boxes are set to the choice in every pass.
    if (this.selectionMode) this.showSelection();
    this.release(); this.guards = this.inputs().filter(input => input.getAttribute('aria-disabled') === 'true').map(observeReadonlyChoice);
    if (this.loading !== this.wasLoading) { this.wasLoading = this.loading; const text = this.loading && this.texts.own('loadingMessage', this.loadingMessage, []); if (text) announce(text); }
    if (!this.report.settle({ sortKey: this.sortKey, sortDirection: this.sortDirection, rows: this.rows, loading: this.loading, server: this.sortMode === 'server' })) return;
    const column = this.columns.find(column => column.key === this.sortKey), message = column && this.texts.own('getSortMessage', this.getSortMessage, [column, this.sortDirection]);
    if (message) announce(message);
  }
  private release(): void { for (const guard of this.guards) guard.destroy(); this.guards = []; }

  protected override get controls(): number { return (this.rowDetailsTemplate ? 1 : 0) + (this.selectionMode ? 1 : 0); }
  // Sorting compares text with the application's locale; without it the rows keep their source order. A server has sorted them already.
  protected override get order() {
    const locale = this.sortKey && this.sortMode !== 'server' ? this.texts.need('locale', this.locale) : null;
    if (!locale) return undefined;
    const column = this.columns.find(column => column.key === this.sortKey);
    return { by: column ? getTableSortValue<Row>({ ...column, cell: this.template(column.cell) }, this.missingText(column) !== null) : this.sortKey, direction: this.sortDirection, locale };
  }
  protected ariaSort(column: HwDataTableColumn<Row>): string | null { return !column.sortable ? null : this.sortKey === column.key ? this.sortDirection : 'none'; }
  protected sortIcon(column: HwDataTableColumn<Row>) { return getSortIcon(this.sortKey === column.key ? this.sortDirection : undefined); }
  protected sortName(column: HwDataTableColumn<Row>): string | null { return this.texts.own('getSortLabel', this.getSortLabel, [column, getNextSortDirection(column, this.sortKey, this.sortDirection)]); }
  protected get hint(): string | null { return this.columns.some(column => column.sortable) ? this.texts.own('sortHint', this.sortHint, []) : null; }
  /** The key is reported when it changed, then the direction when it changed, then the sort as a whole. */
  protected sort(column: HwDataTableColumn<Row>): void {
    const sortKey = column.key, sortDirection: SortDirection = getNextSortDirection(column, this.sortKey, this.sortDirection);
    this.report.ask({ sortKey, sortDirection }, this.rows);
    if (this.sortKey !== sortKey) { this.sortKey = sortKey; this.sortKeyChange.emit(sortKey); }
    if (this.sortDirection !== sortDirection) { this.sortDirection = sortDirection; this.sortDirectionChange.emit(sortDirection); }
    this.sorted.emit({ sortKey, sortDirection });
  }

  private inputs(): HTMLInputElement[] { const table = this.table!.nativeElement; return Array.from(table.querySelectorAll<HTMLInputElement>('.hw-table-select > label > input')).filter(input => input.closest('table') === table); }
  private showSelection(): void { for (const input of this.inputs()) if (input.closest('thead')) { input.checked = this.chosenRows === 'all'; input.indeterminate = this.chosenRows === 'some'; } else input.checked = this.isChosen(input.value); }
  private keyOf = (row: Row, index: number) => this.rowKey?.(row, index) ?? index;
  protected reason(row: Row): string | null { return (this.selectionMode && this.getRowDisabledReason?.(row)) || null; }
  protected selectable = (row: Row): boolean => this.isRowSelectable?.(row) !== false && !this.reason(row);
  protected isChosen(key: string): boolean { return this.selectedKeys.includes(key); }
  private get choices() { return getTableRowOptions(this.rows, this.keyOf, this.selectable); }
  protected get chosenRows(): 'all' | 'some' | 'none' { return getSelectAllState(this.choices, this.selectedKeys); }
  protected get inputName(): string | null { return this.selectionName || (this.selectionMode === 'single' ? `${this.id}-choice` : null); }
  protected rowName(row: Row): string | null { return this.texts.call('getRowSelectionLabel', this.getRowSelectionLabel, [row], 'selectionMode is given'); }
  protected toggleAll(): void { this.select(toggleAllOptions(this.choices, this.selectedKeys)); }
  protected choose(entry: HwTableEntry<Row>, checked: boolean): void {
    if (this.selectable(entry.row)) this.select(this.selectionMode === 'multiple' ? toggleOption(this.choices, this.selectedKeys, entry.name, checked) : [entry.name]);
    this.showSelection();
  }
  protected readonly clear = (): void => { this.select([]); };
  private select(keys: readonly string[]): void { if (sameValue(this.selectedKeys, keys)) return; this.selectedKeys = keys; this.selectedKeysChange.emit([...keys]); }
  /** With several rows to choose the bar is there from the first render, because the text with the count is a status. */
  protected get bulk(): boolean { return this.selectionMode === 'multiple' && Boolean(this.bulkActionsTemplate || this.getSelectedMessage); }
  protected get selectedMessage(): string | null {
    const count = this.selectedKeys.length;
    if (this.bulkActionsTemplate) this.texts.has('getSelectedMessage', this.getSelectedMessage, 'bulkActionsTemplate is given');
    return !count ? null : this.bulkActionsTemplate ? this.texts.call('getSelectedMessage', this.getSelectedMessage, [count]) : this.texts.own('getSelectedMessage', this.getSelectedMessage, [count]);
  }
  /** The chosen keys of other pages, which a form submits as well. */
  protected get otherKeys(): readonly string[] { const { choices } = this; return this.selectionMode && this.selectionName ? this.selectedKeys.filter(key => !choices.some(option => option.value === key)) : []; }

  protected expandable = (row: Row): boolean => this.isRowExpandable?.(row) !== false;
  protected isExpanded(entry: HwTableEntry<Row>): boolean { return Boolean(this.rowDetailsTemplate) && this.expandable(entry.row) && this.expandedKeys.includes(entry.name); }
  protected detailsName(row: Row): string | null { return this.texts.call('getRowDetailsLabel', this.getRowDetailsLabel, [row], 'rowDetailsTemplate is given'); }
  private get entries() { return getTableRowOptions(this.rows, this.keyOf, this.expandable); }
  protected get allExpanded(): boolean { return getSelectAllState(this.entries, this.expandedKeys) === 'all'; }
  protected toggleDetails(entry: HwTableEntry<Row>): void { this.expand(toggleOption(this.entries, this.expandedKeys, entry.name, !this.isExpanded(entry))); }
  protected toggleAllDetails(): void { this.expand(toggleAllOptions(this.entries, this.expandedKeys)); }
  private expand(keys: readonly string[]): void { if (sameValue(this.expandedKeys, keys)) return; this.expandedKeys = keys; this.expandedKeysChange.emit([...keys]); }
}
