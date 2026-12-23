// print-table: a table with one hundred rows and a column that sorts, longer than one page of paper. The content is in
// shared/print.ts.
import { Component } from '@angular/core';
import { HwDataTableComponent } from '@hawiyah/angular';
import { DataTable } from '@hawiyah/react';
import { enhance } from '@hawiyah/vanilla';
import { DataTable as VueDataTable } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase } from '../host';
import { requestTable } from '../shared/print';

const fixture: FixtureCase = {
  vanilla(root, { t, lang }) {
    const { caption, columns, rows } = requestTable(t);
    html(
      root,
      `<div class="hw-table-wrap hw-data-table" tabindex="0" role="region" aria-labelledby="vanilla-requests" data-hw="data-table" data-hw-locale="${lang}"><table class="hw-table" data-variant="striped"><caption id="vanilla-requests">${caption}</caption>
        <thead><tr>${columns.map(({ key, label, sortable }) => `<th scope="col" data-hw-key="${key}">${sortable ? `<button class="hw-button" type="button" data-variant="ghost" data-size="md" data-hw-sort="${key}">${label}<span class="hw-table-sort-icon" aria-hidden="true"></span></button>` : label}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((row) => `<tr><td>${row.number}</td><td>${row.service}</td><td>${row.date}</td></tr>`).join('')}</tbody></table></div>`,
    );
    return enhance(root);
  },
  react: (root, { t, lang }) => mountReact(root, h(DataTable, { ...requestTable(t), locale: lang, variant: 'striped' })),
  vue: (root, { t, lang }) => mountVue(root, { render: () => vh(VueDataTable, { ...requestTable(t), locale: lang, variant: 'striped' }) }),
  angular(root, { t, lang }) {
    @Component({
      selector: 'fixture-print-table',
      standalone: true,
      imports: [HwDataTableComponent],
      template: '<hw-data-table [caption]="table.caption" [emptyMessage]="table.emptyMessage" [locale]="lang" [columns]="table.columns" [rows]="table.rows" variant="striped" />',
    })
    class FixturePrintTable {
      table = requestTable(t);
      lang = lang;
    }
    return mountAngular(root, FixturePrintTable);
  },
};

export default fixture;
