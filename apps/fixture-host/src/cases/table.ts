// table: the Table without a state. A table with a description, figures, dates, a word for a missing value and a total; a
// striped, compact one with rows under headings that close; one without a container, whose text lines up with the page; and
// one without rows that holds a region of its own.
import { Component } from '@angular/core';
import { HwEmptyStateComponent, HwTableComponent } from '@hawiyah/angular';
import { EmptyState, Table } from '@hawiyah/react';
import { createDataTable } from '@hawiyah/vanilla';
import { EmptyState as VueEmptyState, Table as VueTable } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { recorder } from '../shared/requests';
import { filings, tableTexts, type Filing } from '../shared/tables';

const content = (t: FixtureContext['t']) => {
  const text = { ...tableTexts(t), byRegion: t('Requests by region', 'الطلبات حسب المنطقة'), facts: t('Facts of the request', 'بيانات الطلب'), field: t('Field', 'البيان'), value: t('Value', 'القيمة'), emptyTitle: t('Nothing here yet', 'لا يوجد شيء هنا بعد'), emptyText: t('A request that you submit is listed here.', 'تظهر هنا الطلبات التي تقدّمها.') };
  const rows = filings(t).slice(0, 5).map((row) => ({ ...row, day: text.date(row.day), fee: row.fee === null ? null : text.amount(row.fee) }));
  return {
    text, rows,
    main: [{ key: 'id', label: text.number, rowHeader: true, width: '8rem', nowrap: true, footer: text.total }, { key: 'service', label: text.service }, { key: 'day', label: text.day, nowrap: true }, { key: 'fee', label: text.fee, numeric: true, footer: text.amount(2305.75) }],
    short: [{ key: 'id', label: text.number, rowHeader: true }, { key: 'service', label: text.service }, { key: 'fee', label: text.fee, numeric: true }],
    facts: [{ key: 'field', label: text.field, rowHeader: true }, { key: 'value', label: text.value }],
    entries: [{ field: text.number, value: 'REQ-1001' }, { field: text.service, value: rows[0]!.service }, { field: text.place, value: rows[0]!.place }],
  };
};

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const { text, rows, main, short, facts, entries } = content(t), record = recorder(root);
    const missing = `<span class="hw-table-missing">${text.missingMessage}</span>`;
    const head = (columns: typeof short, id: string) => `<thead><tr>${columns.map((column, index) => `<th scope="col" id="${id}-${index}"${column.numeric ? ' data-numeric="true"' : ''}${'width' in column ? ' data-wrap="true"' : ''}>${column.label}</th>`).join('')}</tr></thead>`;
    const wrap = (id: string, attributes = '') => `<div class="hw-table-wrap" data-hw="data-table" tabindex="0" role="region" aria-labelledby="vanilla-${id}"${attributes}>`;
    const line = (row: (typeof rows)[number], dates: boolean) => `<th scope="row"${dates ? ' data-nowrap="true"' : ''}>${row.id}</th><td>${row.service}</td>${dates ? `<td data-nowrap="true">${row.day}</td>` : ''}<td data-numeric="true">${row.fee ?? missing}</td>`;
    const regions = [...new Set(rows.map((row) => row.place))];
    html(root, `<div class="hw-stack">
${wrap('main')}<table class="hw-table" aria-labelledby="vanilla-main" aria-describedby="vanilla-main-description"><caption><span class="hw-table-caption-title" id="vanilla-main">${text.caption}</span><span class="hw-table-description" id="vanilla-main-description">${text.description}</span></caption>
<colgroup><col style="--hw-table-column-size: 8rem"><col><col><col></colgroup>${head(main, 'vanilla-main-column')}<tbody>${rows.map((row) => `<tr>${line(row, true)}</tr>`).join('')}</tbody>
<tfoot><tr><th scope="row" data-nowrap="true">${text.total}</th><td></td><td data-nowrap="true"></td><td data-numeric="true">${main[3]!.footer}</td></tr></tfoot></table></div>
${wrap('regions')}<table class="hw-table" data-variant="striped" data-size="sm" data-dividers="grid"><caption id="vanilla-regions">${text.byRegion}</caption>${head(short, 'vanilla-region-column')}
${regions.map((region) => `<tbody data-hw-group="${region}"><tr class="hw-table-group"><th scope="rowgroup" colspan="3"><button type="button" class="hw-table-group-toggle" data-hw-group-toggle aria-expanded="true">${region}</button></th></tr>${rows.filter((row) => row.place === region).map((row) => `<tr>${line(row, false)}</tr>`).join('')}</tbody>`).join('')}</table></div>
${wrap('facts', ' data-container="false"')}<table class="hw-table"><caption class="hw-sr-only" id="vanilla-facts">${text.facts}</caption>${head(facts as typeof short, 'vanilla-fact-column')}<tbody>${entries.map((entry) => `<tr><th scope="row">${entry.field}</th><td>${entry.value}</td></tr>`).join('')}</tbody></table></div>
${wrap('empty')}<table class="hw-table"><caption id="vanilla-empty">${text.caption}</caption>${head(short, 'vanilla-empty-column')}<tbody><tr><td class="hw-table-empty" colspan="3"><div class="hw-empty"><h3>${text.emptyTitle}</h3><p>${text.emptyText}</p></div></td></tr></tbody></table></div></div>`.replaceAll('\n', ''));
    const tables = [...root.querySelectorAll<HTMLElement>('[data-hw="data-table"]')].map((area) => createDataTable(area, { onCollapsedGroupsChange: (closed) => record({ closed }) }));
    return () => tables.forEach((table) => table.destroy());
  },
  react(root, { t }) {
    const { text, rows, main, short, facts, entries } = content(t), record = recorder(root), shared = { emptyMessage: text.emptyMessage, missingMessage: text.missingMessage };
    return mountReact(root, h('div', { className: 'hw-stack' },
      h(Table<(typeof rows)[number]>, { ...shared, caption: text.caption, description: text.description, columns: main, rows }),
      h(Table<(typeof rows)[number]>, { ...shared, caption: text.byRegion, columns: short, rows, variant: 'striped', size: 'sm', dividers: 'grid', getRowGroup: (row) => row.place, collapsibleGroups: true, onCollapsedGroupsChange: (closed) => record({ closed }) }),
      h(Table<(typeof entries)[number]>, { ...shared, caption: text.facts, captionHidden: true, container: false, columns: facts, rows: entries }),
      h(Table<(typeof rows)[number]>, { caption: text.caption, columns: short, rows: [], empty: h(EmptyState, { title: text.emptyTitle, description: text.emptyText }) })));
  },
  vue(root, { t }) {
    const { text, rows, main, short, facts, entries } = content(t), record = recorder(root), shared = { emptyMessage: text.emptyMessage, missingMessage: text.missingMessage };
    return mountVue(root, { render: () => vh('div', { class: 'hw-stack' }, [
      vh(VueTable, { ...shared, caption: text.caption, description: text.description, columns: main, rows }),
      vh(VueTable, { ...shared, caption: text.byRegion, columns: short, rows, variant: 'striped', size: 'sm', dividers: 'grid', getRowGroup: (row: object) => (row as Filing).place, collapsibleGroups: true, 'onUpdate:collapsedGroups': (closed: string[]) => record({ closed }) }),
      vh(VueTable, { ...shared, caption: text.facts, captionHidden: true, container: false, columns: facts, rows: entries }),
      vh(VueTable, { caption: text.caption, columns: short, rows: [] }, { empty: () => vh(VueEmptyState, { title: text.emptyTitle, description: text.emptyText }) }),
    ]) });
  },
  angular(root, { t }) {
    const shown = content(t), record = recorder(root);
    @Component({
      selector: 'fixture-table',
      standalone: true,
      imports: [HwEmptyStateComponent, HwTableComponent],
      template: `<div class="hw-stack"><hw-table [caption]="text.caption" [description]="text.description" [emptyMessage]="text.emptyMessage" [missingMessage]="text.missingMessage" [columns]="main" [rows]="rows" />
<hw-table [caption]="text.byRegion" [emptyMessage]="text.emptyMessage" [missingMessage]="text.missingMessage" [columns]="short" [rows]="rows" variant="striped" size="sm" dividers="grid" [getRowGroup]="place" collapsibleGroups (collapsedGroupsChange)="record({closed: $event})" />
<hw-table [caption]="text.facts" captionHidden [container]="false" [emptyMessage]="text.emptyMessage" [columns]="facts" [rows]="entries" />
<ng-template #empty><hw-empty-state [title]="text.emptyTitle" [description]="text.emptyText" /></ng-template><hw-table [caption]="text.caption" [columns]="short" [rows]="[]" [emptyTemplate]="empty" /></div>`,
    })
    class FixtureTable { text = shown.text; rows = shown.rows; main = shown.main; short = shown.short; facts = shown.facts; entries = shown.entries; record = record; place = (row: Pick<Filing, 'place'>) => row.place; }
    return mountAngular(root, FixtureTable);
  },
};
export default fixture;
