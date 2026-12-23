import { Component, EventEmitter, Input, Output, TemplateRef } from '@angular/core';
import { sortRows } from '@hawiyah/core';
import { NgTemplateOutlet } from '@angular/common';
import { HwIconComponent } from './icon';
import { cellTemplate, tableCell, tableCells } from './table-templates';
import { forwardedAriaHost } from './host-attributes';
import { injectId } from './ids';
import { HwTexts } from './text';

export type HwDataTableRow = Record<string, unknown>;
/** `label` is the plain heading of the column and the text of its sort button; `cell` displays the cell of each row. */
export interface HwDataTableColumn<Row = HwDataTableRow> { key: string; label: string; sortable?: boolean; rowHeader?: boolean; cell?: TemplateRef<{$implicit: Row; index: number; column: HwDataTableColumn<Row>}>; }
@Component({selector: 'hw-data-table', exportAs: 'hwDataTable', standalone: true, imports: [HwIconComponent, NgTemplateOutlet], host: forwardedAriaHost, template: `<div class="hw-table-wrap hw-data-table" tabindex="0" role="region" [attr.aria-labelledby]="captionId"><table class="hw-table" [attr.data-variant]="variant" [attr.data-size]="size" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby"><caption [id]="captionId">{{ caption }}</caption><thead><tr>@for (column of columns; track column.key) {<th scope="col" [attr.aria-sort]="sortKey === column.key ? sortDirection : (column.sortable ? 'none' : null)">@if (column.sortable) {<button type="button" class="hw-button" data-variant="ghost" data-size="md" [attr.aria-label]="texts.own('getSortLabel', getSortLabel, [column, nextDirection(column.key)])" (click)="sort(column.key)">{{ column.label }}<hw-icon size="sm" [name]="sortKey === column.key ? (sortDirection === 'ascending' ? 'arrow-up-02' : 'arrow-down-02') : 'arrow-data-transfer-vertical'" /></button>} @else {<ng-container>{{ column.label }}</ng-container>}</th>}</tr></thead><tbody>@for (row of sortedRows; track trackRow($index, row); let index = $index) {<tr>${tableCells}</tr>} @empty {<tr><td [attr.colspan]="columns.length || 1">{{ texts.need('emptyMessage', emptyMessage) }}</td></tr>}</tbody></table></div>${tableCell}`})
export class HwDataTableComponent<Row extends HwDataTableRow = HwDataTableRow> {
  protected readonly captionId = injectId('hw-data-table-caption');
  protected readonly cellTemplate = cellTemplate;
  /** Written on the host, these reach the table; the host keeps none of them. */
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  /** Identity of a row for rendering; without it rows are tracked by index, and sorting rewrites the rows in place. */
  @Input() rowKey?: (row: Row, index: number) => string | number;
  protected trackRow(index: number, row: Row): string | number { return this.rowKey ? this.rowKey(row, index) : index; }
  @Input({required: true}) caption = ''; @Input() columns: readonly HwDataTableColumn<Row>[] = []; @Input() rows: readonly Row[] = []; /** BCP 47 tag handed to core sortRows. There is no default: without it the rows keep their source order. */ @Input() locale = ''; /** Text of the single cell rendered when there are no rows. */ @Input({required: true}) emptyMessage = ''; @Input() sortKey = ''; @Input() sortDirection: 'ascending' | 'descending' = 'ascending'; @Output() readonly sortKeyChange = new EventEmitter<string>(); @Output() readonly sortDirectionChange = new EventEmitter<'ascending' | 'descending'>();
  @Input() variant?: 'default' | 'striped' | 'bordered';
  @Input() size?: 'sm' | 'md' | 'lg';
  /** Optional accessible name of a sort button; direction is the order the button will apply. Without it the button is named by the column label and aria-sort carries the state. */
  @Input() getSortLabel?: string | ((column: HwDataTableColumn<Row>, direction: 'ascending' | 'descending') => string);
  protected readonly texts = new HwTexts('hw-data-table');
  protected nextDirection(key: string): 'ascending' | 'descending' { return this.sortKey === key && this.sortDirection === 'ascending' ? 'descending' : 'ascending'; }
  protected get sortedRows(): readonly Row[] { const locale = this.sortKey ? this.texts.need('locale', this.locale) : null; return locale ? sortRows(this.rows, this.sortKey, this.sortDirection, locale) : this.rows; }
  /** The key is reported when it changed, then the direction when it changed. */
  protected sort(key: string): void { const direction = this.nextDirection(key); if (this.sortKey !== key) { this.sortKey = key; this.sortKeyChange.emit(key); } if (this.sortDirection !== direction) { this.sortDirection = direction; this.sortDirectionChange.emit(direction); } }
}
