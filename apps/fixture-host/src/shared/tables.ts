// The data-table and table-stack cases: the same requests in a DataTable with every part it has. The first keeps the header,
// the first and the last column in view inside an area with a height of its own; the second shows each row as a block on a
// small screen. The columns, the texts and the actions are the application's part.
import { Component } from '@angular/core';
import { HwButtonDirective, HwDataTableComponent, HwIconButtonComponent, HwIconComponent } from '@hawiyah/angular';
import { formatDate, formatNumber } from '@hawiyah/core';
import { Button, DataTable, Icon, IconButton } from '@hawiyah/react';
import type { DataTableColumn } from '@hawiyah/react';
import { createDataTable } from '@hawiyah/vanilla';
import { Button as VueButton, DataTable as VueDataTable, Icon as VueIcon, IconButton as VueIconButton } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { recorder } from './requests';

type Translate = FixtureContext['t'];
export interface Filing { id: string; service: string; place: string; day: string; fee: number | null; closed: boolean }

export function filings(t: Translate): Filing[] {
  const services = [t('Issue a construction licence', 'إصدار رخصة إنشائية'), t('Renew a commercial licence', 'تجديد رخصة تجارية'), t('Certified copy', 'نسخة مصدّقة')];
  const places = [t('Riyadh', 'الرياض'), t('Eastern Province', 'المنطقة الشرقية')];
  return [1250.5, null, 75, 0, 980.25, 12400, 300, 45.75].map((fee, index) => ({ id: `REQ-${1001 + index * 7}`, service: services[index % 3]!, place: places[index % 2]!, day: `2026-02-${String(26 - (index * 5) % 13).padStart(2, '0')}`, fee, closed: index === 2 }));
}
export const tableTexts = (t: Translate) => {
  const locale = t('en-GB', 'ar-SA');
  return {
    locale, caption: t('Requests', 'الطلبات'), description: t('Fees are in Saudi riyals.', 'الرسوم بالريال السعودي.'), emptyMessage: t('No requests', 'لا توجد طلبات'), missingMessage: t('Not set yet', 'لم تُحدَّد بعد'),
    number: t('Number', 'الرقم'), service: t('Service', 'الخدمة'), place: t('Region', 'المنطقة'), day: t('Submitted on', 'تاريخ التقديم'), fee: t('Fee', 'الرسوم'), alerts: t('Notifications', 'الإشعارات'), actions: t('Actions', 'الإجراءات'), total: t('Total of this page', 'مجموع هذه الصفحة'),
    date: (day: string) => formatDate(day, { locale, day: 'numeric', month: 'short', year: 'numeric' }), amount: (fee: number) => formatNumber(fee, { locale, minimumFractionDigits: 2 }),
    selectAll: t('Choose all requests', 'تحديد جميع الطلبات'), select: (row: Filing) => t(`Choose request ${row.id}`, `تحديد الطلب ${row.id}`), reason: t('Closed: it cannot be withdrawn.', 'مغلق: لا يمكن سحبه.'),
    selected: (count: number) => t(`${count} chosen`, `العدد المحدد: ${count}`), withdraw: t('Withdraw', 'سحب الطلبات'), clear: t('Clear the choice', 'إلغاء التحديد'),
    details: (row: Filing) => t(`Details of request ${row.id}`, `تفاصيل الطلب ${row.id}`), detailsLabel: t('Details', 'التفاصيل'), note: (row: Filing) => t(`Request ${row.id} waits for a certified copy of the deed.`, `الطلب ${row.id} بانتظار نسخة مصدّقة من الصك.`),
    add: t('New request', 'طلب جديد'), filter: t('Filter by service', 'تصفية حسب الخدمة'), remove: (row: Filing) => t(`Delete request ${row.id}`, `حذف الطلب ${row.id}`), count: t('8 of 45 requests', '8 من 45 طلبًا'),
    hint: t('The headings sort the table.', 'ترتّب عناوين الأعمدة الجدول.'), sorted: (label: string, direction: string) => t(`Sorted by ${label}, ${direction}`, direction === 'ascending' ? `مرتب تصاعديًا حسب ${label}` : `مرتب تنازليًا حسب ${label}`),
  };
};
const sum = (rows: readonly Filing[]) => rows.reduce((total, { fee }) => total + (fee ?? 0), 0);

const icon = (name: string) => `<span class="hw-icon" data-size="sm" data-icon="${name}" aria-hidden="true"></span>`;
const iconButton = (name: string, label: string) => `<button class="hw-button hw-icon-button" type="button" data-variant="ghost" data-size="sm" aria-label="${label}"><span aria-hidden="true"><span class="hw-icon" data-icon="${name}" aria-hidden="true"></span></span></button>`;
const expander = (label: string) => `<button class="hw-button hw-icon-button" type="button" data-variant="ghost" data-size="sm" aria-label="${label}" aria-expanded="false"><span class="hw-icon" data-icon="arrow-down-01" aria-hidden="true"></span></button>`;

/** The documented markup. createDataTable adds the roles and the labels of the blocks, the order, the choice and the tab stop. */
function markup(t: Translate, stack: boolean): string {
  const text = tableTexts(t), rows = filings(t), column = (number: number) => `id="vanilla-column-${number}"`;
  const sort = (key: string, label: string, start = '') => `<button class="hw-button" type="button" data-variant="ghost" data-size="md" data-hw-sort="${key}"${start}>${label}${icon('arrow-data-transfer-vertical')}</button>`;
  const held = stack ? '' : ' data-sticky="start"', end = stack ? '' : ' data-sticky="end"';
  return `<div class="hw-data-table" data-hw-selection-mode="multiple">
<div class="hw-table-toolbar"><div class="hw-table-tools hw-toolbar"><button class="hw-button" type="button" data-variant="secondary" data-size="md">${text.add}</button></div>
<div class="hw-table-bulk"><p class="hw-table-selected" role="status"></p><div class="hw-table-bulk-actions" data-hw-bulk-actions hidden><button class="hw-button" type="button" data-variant="secondary" data-size="sm">${text.withdraw}</button><button class="hw-button" type="button" data-variant="ghost" data-size="sm" data-hw-clear-selection>${text.clear}</button></div></div></div>
<div class="hw-table-wrap" tabindex="0" role="region" aria-labelledby="vanilla-caption"${stack ? ' data-responsive="stack"' : ' data-max-height="true" style="--hw-table-max-block-size: 24rem"'}>
<table class="hw-table"${stack ? '' : ' data-sticky-header="true" data-sticky-footer="true"'} aria-labelledby="vanilla-caption" aria-describedby="vanilla-description">
<caption><span class="hw-table-caption-title" id="vanilla-caption">${text.caption}</span><span class="hw-table-description" id="vanilla-description">${text.description}</span><span class="hw-sr-only"> ${text.hint}</span></caption>
<thead><tr><th class="hw-table-expand" scope="col"${held}><span class="hw-sr-only">${text.detailsLabel}</span></th>
<th class="hw-table-select" scope="col"${held}><label class="hw-table-select-target"><input class="hw-checkbox" type="checkbox" aria-label="${text.selectAll}"></label></th>
<th scope="col" data-hw-key="id" ${column(0)}${held}>${text.number}</th>
<th scope="col" data-hw-key="service" ${column(1)} style="--hw-table-column-min-size: 14rem"><div class="hw-table-heading">${sort('service', text.service)}<span class="hw-table-heading-actions">${iconButton('filter-horizontal', text.filter)}</span></div></th>
<th scope="col" ${column(2)}>${text.place}</th>
<th scope="col" data-hw-key="day" ${column(3)}>${sort('day', text.day, ' data-hw-sort-start="descending"')}</th>
<th scope="col" data-hw-key="fee" data-hw-type="number" data-numeric="true" ${column(4)}>${sort('fee', text.fee)}</th>
<th scope="col" ${column(5)}>${text.alerts}</th>
<th scope="col" ${column(6)}${end}><span class="hw-sr-only">${text.actions}</span></th></tr></thead>
<tbody>${rows.map((row, index) => `<tr data-hw-row-key="${row.id}"><td class="hw-table-expand"${held}>${expander(text.details(row))}</td>
<td class="hw-table-select"${held}><label class="hw-table-select-target"><input class="hw-checkbox" type="checkbox" value="${row.id}" aria-label="${text.select(row)}"${row.id === 'REQ-1008' ? ' checked' : ''}${row.closed ? ` aria-disabled="true" aria-describedby="vanilla-reason-${index}"` : ''}></label></td>
<th scope="row" id="vanilla-row-${index}"${held}>${row.id}${row.closed ? `<span class="hw-table-reason" id="vanilla-reason-${index}">${text.reason}</span>` : ''}</th><td>${row.service}</td><td>${row.place}</td>
<td data-nowrap="true" data-hw-sort-value="${row.day}">${text.date(row.day)}</td>
<td data-numeric="true"${row.fee === null ? '' : ` data-hw-sort-value="${row.fee}"`}>${row.fee === null ? `<span class="hw-table-missing">${text.missingMessage}</span>` : text.amount(row.fee)}</td>
<td><input class="hw-switch" type="checkbox" role="switch" aria-labelledby="vanilla-row-${index} vanilla-column-5"></td>
<td${end}><div class="hw-table-actions">${iconButton('cancel-circle', text.remove(row))}</div></td></tr>
<tr class="hw-table-details" hidden><td colspan="9"><p>${text.note(row)}</p></td></tr>`).join('')}</tbody>
<tfoot><tr><td class="hw-table-expand"${held}></td><td class="hw-table-select"${held}></td><th scope="row"${held}>${text.total}</th><td></td><td></td><td data-nowrap="true"></td><td data-numeric="true">${text.amount(sum(rows))}</td><td></td><td${end}></td></tr></tfoot>
</table></div><div class="hw-table-footer"><p>${text.count}</p></div></div>`.replaceAll('\n', '');
}

export function dataTableCase(stack: boolean): FixtureCase {
  const look = stack ? { responsive: 'stack' as const } : { stickyHeader: true, stickyFooter: true, maxHeight: '24rem' };
  const [start, end] = stack ? [undefined, undefined] : ['start' as const, 'end' as const], chosen = ['REQ-1008', 'REQ-2000'];
  /** What the three frameworks take under the same names. */
  const shared = (t: Translate) => {
    const text = tableTexts(t);
    return {
      text, rows: filings(t),
      props: {
        ...look, caption: text.caption, description: text.description, emptyMessage: text.emptyMessage, missingMessage: text.missingMessage, locale: text.locale, sortHint: text.hint,
        rowKey: (row: Filing) => row.id, selectionMode: 'multiple' as const, selectAllLabel: text.selectAll, getRowSelectionLabel: text.select, getRowDisabledReason: (row: Filing) => (row.closed ? text.reason : undefined),
        getSelectedMessage: text.selected, getRowDetailsLabel: text.details, rowDetailsLabel: text.detailsLabel, getSortMessage: (column: { label: unknown }, direction: string) => text.sorted(String(column.label), direction),
      },
      columns: [
        { key: 'id', label: text.number, rowHeader: true, sticky: start, footer: text.total },
        { key: 'service', label: text.service, sortable: true, minWidth: '14rem' },
        { key: 'place', label: text.place },
        { key: 'day', label: text.day, sortable: true, sortStart: 'descending' as const, nowrap: true },
        { key: 'fee', label: text.fee, sortable: true, numeric: true, footer: text.amount(sum(filings(t))) },
        { key: 'alerts', label: text.alerts },
        { key: 'actions', label: text.actions, labelHidden: true, sticky: end },
      ],
    };
  };
  return {
    vanilla(root, { t }) {
      const text = tableTexts(t), log = recorder(root); html(root, markup(t, stack));
      // The setters report like the reader does. What the page itself chooses at the start is not a part of the log.
      let started = false; const record = (entry: unknown) => { if (started) log(entry); };
      const label = { service: text.service, day: text.day, fee: text.fee } as Record<string, string>;
      const table = createDataTable(root.querySelector<HTMLElement>('.hw-data-table')!, {
        locale: text.locale, getSelectedMessage: text.selected, getSortMessage: ({ key }, direction) => text.sorted(label[key]!, direction),
        onSort: (sort) => record({ sort }), onSelectedKeysChange: (keys) => record({ keys }), onExpandedKeysChange: (open) => record({ open }),
      });
      table.setSelectedKeys(chosen); table.setExpandedKeys(['REQ-1001']); started = true;
      return () => table.destroy();
    },
    react(root, { t }) {
      const { text, rows, props, columns } = shared(t), record = recorder(root);
      const cells: Partial<Record<string, DataTableColumn<Filing>['cell']>> = {
        day: (row) => text.date(row.day), alerts: (_row, _index, { labelledBy }) => h('input', { className: 'hw-switch', type: 'checkbox', role: 'switch', 'aria-labelledby': labelledBy }),
        fee: (row) => (row.fee === null ? h('span', { className: 'hw-table-missing' }, text.missingMessage) : text.amount(row.fee)),
        actions: (row) => h('div', { className: 'hw-table-actions' }, h(IconButton, { label: text.remove(row), size: 'sm' }, h(Icon, { name: 'cancel-circle' }))),
      };
      return mountReact(root, h(DataTable<Filing>, {
        ...props, rows, columns: columns.map((column) => ({ ...column, cell: cells[column.key], ...(column.key === 'service' && { headerActions: h(IconButton, { label: text.filter, size: 'sm' }, h(Icon, { name: 'filter-horizontal' })) }) })),
        toolbar: h(Button, { variant: 'secondary' }, text.add), footer: h('p', null, text.count),
        bulkActions: ({ clear }) => [h(Button, { key: 'withdraw', variant: 'secondary', size: 'sm' }, text.withdraw), h(Button, { key: 'clear', variant: 'ghost', size: 'sm', onClick: clear }, text.clear)],
        renderRowDetails: (row) => h('p', null, text.note(row)), defaultSelectedKeys: chosen, defaultExpandedKeys: ['REQ-1001'],
        onSort: (sort) => record({ sort }), onSelectedKeysChange: (keys) => record({ keys }), onExpandedKeysChange: (open) => record({ open }),
      }));
    },
    vue(root, { t }) {
      const { text, rows, props, columns } = shared(t), record = recorder(root);
      return mountVue(root, { render: () => vh(VueDataTable, {
        ...props, rows, columns, defaultSelectedKeys: chosen, defaultExpandedKeys: ['REQ-1001'],
        onSort: (sort: unknown) => record({ sort }), 'onUpdate:selectedKeys': (keys: string[]) => record({ keys }), 'onUpdate:expandedKeys': (open: string[]) => record({ open }),
      } as never, {
        toolbar: () => vh(VueButton, { variant: 'secondary' }, () => text.add), footer: () => vh('p', text.count),
        'bulk-actions': ({ clear }: { clear: () => void }) => [vh(VueButton, { variant: 'secondary', size: 'sm' }, () => text.withdraw), vh(VueButton, { variant: 'ghost', size: 'sm', onClick: clear }, () => text.clear)],
        'header-actions-service': () => vh(VueIconButton, { label: text.filter, size: 'sm' }, () => vh(VueIcon, { name: 'filter-horizontal' })),
        'cell-day': ({ row }: { row: Filing }) => text.date(row.day), 'cell-fee': ({ row }: { row: Filing }) => (row.fee === null ? vh('span', { class: 'hw-table-missing' }, text.missingMessage) : text.amount(row.fee)),
        'cell-alerts': ({ labelledBy }: { labelledBy: string }) => vh('input', { class: 'hw-switch', type: 'checkbox', role: 'switch', 'aria-labelledby': labelledBy }),
        'cell-actions': ({ row }: { row: Filing }) => vh('div', { class: 'hw-table-actions' }, [vh(VueIconButton, { label: text.remove(row), size: 'sm' }, () => vh(VueIcon, { name: 'cancel-circle' }))]),
        'row-details': ({ row }: { row: Filing }) => vh('p', text.note(row)),
      } as never) });
    },
    angular(root, { t }) {
      const { text, rows, props, columns } = shared(t), record = recorder(root);
      @Component({
        selector: 'fixture-data-table',
        standalone: true,
        imports: [HwButtonDirective, HwDataTableComponent, HwIconButtonComponent, HwIconComponent],
        template: `<ng-template #day let-row>{{ text.date(row.day) }}</ng-template><ng-template #fee let-row>@if (row.fee === null) {<span class="hw-table-missing">{{ text.missingMessage }}</span>} @else {<ng-container>{{ text.amount(row.fee) }}</ng-container>}</ng-template>
<ng-template #alerts let-labelledBy="labelledBy"><input class="hw-switch" type="checkbox" role="switch" [attr.aria-labelledby]="labelledBy"></ng-template>
<ng-template #actions let-row><div class="hw-table-actions"><hw-icon-button [label]="text.remove(row)" size="sm"><hw-icon name="cancel-circle" /></hw-icon-button></div></ng-template>
<ng-template #filter><hw-icon-button [label]="text.filter" size="sm"><hw-icon name="filter-horizontal" /></hw-icon-button></ng-template><ng-template #details let-row><p>{{ text.note(row) }}</p></ng-template>
<ng-template #bulk let-clear="clear"><button hwButton variant="secondary" size="sm">{{ text.withdraw }}</button><button hwButton variant="ghost" size="sm" (click)="clear()">{{ text.clear }}</button></ng-template>
<hw-data-table [rows]="rows" [columns]="columnsWith({day, fee, alerts, actions}, filter)" [caption]="props.caption" [description]="props.description" [emptyMessage]="props.emptyMessage" [missingMessage]="props.missingMessage" [locale]="props.locale" [sortHint]="props.sortHint" [rowKey]="props.rowKey"
 selectionMode="multiple" [selectAllLabel]="props.selectAllLabel" [getRowSelectionLabel]="props.getRowSelectionLabel" [getRowDisabledReason]="props.getRowDisabledReason" [getSelectedMessage]="props.getSelectedMessage" [getRowDetailsLabel]="props.getRowDetailsLabel" [rowDetailsLabel]="props.rowDetailsLabel" [getSortMessage]="props.getSortMessage"
 [responsive]="look.responsive ?? 'scroll'" [stickyHeader]="look.stickyHeader ?? false" [stickyFooter]="look.stickyFooter ?? false" [maxHeight]="look.maxHeight ?? ''" [bulkActionsTemplate]="bulk" [rowDetailsTemplate]="details"
 [selectedKeys]="chosen" [expandedKeys]="['REQ-1001']" (sorted)="record({sort: $event})" (selectedKeysChange)="record({keys: $event})" (expandedKeysChange)="record({open: $event})"><button hwButton hwDataTableToolbar variant="secondary">{{ text.add }}</button><p hwDataTableFooter>{{ text.count }}</p></hw-data-table>`,
      })
      class FixtureDataTable {
        text = text; rows = rows; props = props; record = record; chosen = chosen; look: { responsive?: 'stack'; stickyHeader?: boolean; stickyFooter?: boolean; maxHeight?: string } = look; private held?: unknown[];
        columnsWith(cells: Record<string, unknown>, filter: unknown) { return (this.held ??= columns.map((column) => ({ ...column, cell: cells[column.key], ...(column.key === 'service' && { headerActions: filter }) }))) as never[]; }
      }
      return mountAngular(root, FixtureDataTable);
    },
  };
}
