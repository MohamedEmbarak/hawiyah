import { Component, Input, TemplateRef } from '@angular/core';
import type { DoCheck } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { injectId } from './ids';
import { HwTexts } from './text';
import { forwardedAriaHost } from './host-attributes';
import { cellTemplate, tableCell, tableCells } from './table-templates';

export type HwTableRow = Record<string, unknown>;
/** `label` is the plain heading of the column; `cell` displays the cell of each row in place of the row value as text. */
export interface HwTableColumn<Row = HwTableRow> { key: string; label: string; rowHeader?: boolean; cell?: TemplateRef<{$implicit: Row; index: number; column: HwTableColumn<Row>}> }
@Component({selector: 'hw-table', exportAs: 'hwTable', standalone: true, imports: [NgTemplateOutlet], host: forwardedAriaHost, template: `<div class="hw-table-wrap" tabindex="0" [attr.role]="caption ? 'region' : null" [attr.aria-labelledby]="caption ? captionId : null"><table class="hw-table" [attr.data-variant]="variant" [attr.data-size]="size" [attr.aria-label]="ariaLabel" [attr.aria-labelledby]="ariaLabelledby" [attr.aria-describedby]="ariaDescribedby">@if (caption) {<caption [id]="captionId">{{ caption }}</caption>}<thead><tr>@for (column of columns; track column.key) {<th scope="col">{{ column.label }}</th>}</tr></thead><tbody>@for (row of rows; track trackRow($index, row); let index = $index) {<tr>${tableCells}</tr>} @empty {<tr><td [attr.colspan]="columns.length || 1">{{ texts.need('emptyMessage', emptyMessage) }}</td></tr>}</tbody></table></div>${tableCell}`})
export class HwTableComponent<Row extends HwTableRow = HwTableRow> implements DoCheck {
  /** Visible caption and name of the table. Required unless aria-label or aria-labelledby names the table. */
  @Input() caption = '';
  protected readonly captionId = injectId('hw-table-caption');
  protected readonly cellTemplate = cellTemplate;
  /** Written on the host, these reach the table; the host keeps none of them. */
  @Input({alias: 'aria-label'}) ariaLabel: string | null = null;
  @Input({alias: 'aria-labelledby'}) ariaLabelledby: string | null = null;
  @Input({alias: 'aria-describedby'}) ariaDescribedby: string | null = null;
  ngDoCheck(): void { if (!this.ariaLabel && !this.ariaLabelledby) this.texts.need('caption', this.caption); }
  @Input() columns: readonly HwTableColumn<Row>[] = [];
  @Input() rows: readonly Row[] = [];
  /** Identity of a row for rendering; without it rows are tracked by index. */
  @Input() rowKey?: (row: Row, index: number) => string | number;
  protected trackRow(index: number, row: Row): string | number { return this.rowKey ? this.rowKey(row, index) : index; }
  @Input() variant?: 'default' | 'striped' | 'bordered';
  @Input() size?: 'sm' | 'md' | 'lg';
  /** Text of the single cell rendered when there are no rows. */
  @Input({required: true}) emptyMessage = '';
  protected readonly texts = new HwTexts('hw-table');
}
