// data-table-choice: two tables. In the first the reader chooses one request with a radio, in a form that needs an answer,
// and a press anywhere else in a row follows the link of the row. The second waits for its rows and shows placeholders.
import { Component } from '@angular/core';
import { HwDataTableComponent } from '@hawiyah/angular';
import { DataTable } from '@hawiyah/react';
import type { DataTableColumn } from '@hawiyah/react';
import { createDataTable } from '@hawiyah/vanilla';
import { DataTable as VueDataTable } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { recorder } from '../shared/requests';
import { filings, tableTexts, type Filing } from '../shared/tables';

const content = (t: FixtureContext['t']) => {
  const text = tableTexts(t);
  return {
    text, rows: filings(t).slice(0, 4),
    columns: [{ key: 'id', label: text.number, rowHeader: true }, { key: 'service', label: text.service }, { key: 'fee', label: text.fee, numeric: true }],
    props: { caption: text.caption, emptyMessage: text.emptyMessage, missingMessage: text.missingMessage, rowKey: (row: Filing) => row.id, selectionMode: 'single' as const, selectionLabel: t('Choose', 'اختيار'), getRowSelectionLabel: text.select, isRowSelectable: (row: Filing) => !row.closed, selectionName: 'request', selectionRequired: true, clickableRows: true },
    waiting: { caption: t('Closed requests', 'الطلبات المغلقة'), emptyMessage: text.emptyMessage, loading: true, skeletonRows: 3 },
  };
};

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { text, rows, columns, props, waiting } = content(t), record = recorder(root);
    const heads = (id: string) => columns.map((column, index) => `<th scope="col" id="vanilla-${id}-${index}"${column.numeric ? ' data-numeric="true"' : ''}>${column.label}</th>`).join('');
    html(root, `<form class="hw-stack"><div class="hw-data-table" data-hw-selection-mode="single" data-hw-selection-name="request"><div class="hw-table-wrap" tabindex="0" role="region" aria-labelledby="vanilla-choice"><table class="hw-table" data-clickable-rows="true"><caption id="vanilla-choice">${text.caption}</caption>
<thead><tr><th class="hw-table-select" scope="col"><span class="hw-sr-only">${props.selectionLabel}</span></th>${heads('choice')}</tr></thead>
<tbody>${rows.map((row, index) => `<tr data-hw-row-key="${row.id}"><td class="hw-table-select"><label class="hw-table-select-target"><input class="hw-radio" type="radio" name="request" value="${row.id}" required aria-label="${text.select(row)}"${row.closed ? ' disabled' : ''}></label></td><th scope="row" id="vanilla-choice-row-${index}"><a class="hw-link" href="#vanilla-${row.id}">${row.id}</a></th><td>${row.service}</td><td data-numeric="true">${row.fee === null ? `<span class="hw-table-missing">${text.missingMessage}</span>` : row.fee}</td></tr>`).join('')}</tbody></table></div></div>
<div class="hw-data-table" data-hw-loading="true" data-hw-skeleton-rows="3"><div class="hw-table-wrap" tabindex="0" role="region" aria-labelledby="vanilla-waiting"><table class="hw-table"><caption id="vanilla-waiting">${waiting.caption}</caption><thead><tr>${heads('waiting')}</tr></thead><tbody></tbody></table></div></div></form>`.replaceAll('\n', ''));
    const tables = [...root.querySelectorAll<HTMLElement>('.hw-data-table')].map((table) => createDataTable(table, { onSelectedKeysChange: (keys) => record({ keys }) }));
    return () => tables.forEach((table) => table.destroy());
  },
  react(root, { t }) {
    const { rows, columns, props, waiting } = content(t), record = recorder(root);
    const linked: DataTableColumn<Filing>[] = columns.map((column) => (column.key === 'id' ? { ...column, cell: (row) => h('a', { className: 'hw-link', href: `#react-${row.id}` }, row.id) } : column));
    return mountReact(root, h('form', { className: 'hw-stack' }, h(DataTable<Filing>, { ...props, rows, columns: linked, onSelectedKeysChange: (keys: string[]) => record({ keys }) }), h(DataTable<Filing>, { ...waiting, rows: [], columns })));
  },
  vue(root, { t }) {
    const { rows, columns, props, waiting } = content(t), record = recorder(root);
    return mountVue(root, { render: () => vh('form', { class: 'hw-stack' }, [
      vh(VueDataTable, { ...props, rows, columns, 'onUpdate:selectedKeys': (keys: string[]) => record({ keys }) } as never, { 'cell-id': ({ row }: { row: Filing }) => vh('a', { class: 'hw-link', href: `#vue-${row.id}` }, row.id) } as never),
      vh(VueDataTable, { ...waiting, rows: [], columns }),
    ]) });
  },
  angular(root, { t }) {
    const shown = content(t), record = recorder(root);
    @Component({
      selector: 'fixture-data-table-choice',
      standalone: true,
      imports: [HwDataTableComponent],
      template: `<ng-template #link let-row><a class="hw-link" [href]="'#angular-' + row.id">{{ row.id }}</a></ng-template><form class="hw-stack"><hw-data-table [rows]="rows" [columns]="linked(link)" [caption]="props.caption" [emptyMessage]="props.emptyMessage" [missingMessage]="props.missingMessage" [rowKey]="props.rowKey"
 selectionMode="single" [selectionLabel]="props.selectionLabel" [getRowSelectionLabel]="props.getRowSelectionLabel" [isRowSelectable]="props.isRowSelectable" selectionName="request" selectionRequired clickableRows (selectedKeysChange)="record({keys: $event})" />
<hw-data-table [caption]="waiting.caption" [emptyMessage]="waiting.emptyMessage" loading [skeletonRows]="waiting.skeletonRows" [columns]="columns" [rows]="[]" /></form>`,
    })
    class FixtureChoice {
      rows = shown.rows; columns = shown.columns; props = shown.props; waiting = shown.waiting; record = record; private held?: unknown[];
      linked(link: unknown) { return (this.held ??= shown.columns.map((column) => (column.key === 'id' ? { ...column, cell: link } : column))) as never[]; }
    }
    return mountAngular(root, FixtureChoice);
  },
};
export default fixture;
