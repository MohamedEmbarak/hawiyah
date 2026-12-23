import { Component, Input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { HwTexts } from './text';
import { HwTableFrame, HwTableRowDirective } from './table-frame';
import type { HwTableColumn, HwTableRow } from './table-frame';
import { tableTemplate } from './table-templates';

export type { HwTableCellContext, HwTableColumn, HwTableRow, HwTableRowProps } from './table-frame';

/** A table of `columns` and `rows`. For rows that the application writes itself there is `table[hwTable]`. */
@Component({selector: 'hw-table', exportAs: 'hwTable', standalone: true, imports: [NgTemplateOutlet, HwTableRowDirective], template: tableTemplate(false)})
export class HwTableComponent<Row extends object = HwTableRow> extends HwTableFrame<Row> {
  /** Name of the table and of its scrolling area. Required, unless `captionTemplate` or aria-label names the table. */
  @Input() caption = '';
  @Input() columns: readonly HwTableColumn<Row>[] = [];
  @Input() rows: readonly Row[] = [];
  protected readonly component = 'hw-table';
  protected readonly texts = new HwTexts('hw-table');
}
