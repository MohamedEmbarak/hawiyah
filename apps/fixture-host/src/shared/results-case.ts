// The results-view cases: the same list of requests in one of the four states, with every region that shows in it. The long
// title belongs to the states that have the fewest parts.
import { Component } from '@angular/core';
import { HwButtonDirective, HwPaginationComponent, HwResultsViewComponent, HwSkeletonComponent, HwTableComponent } from '@hawiyah/angular';
import { Button, Pagination, ResultsView, Skeleton, Table } from '@hawiyah/react';
import type { ResultsStatus } from '@hawiyah/react';
import { createPagination, createResultsView, enhance } from '@hawiyah/vanilla';
import { Button as VueButton, Pagination as VuePagination, ResultsView as VueResultsView, Skeleton as VueSkeleton, Table as VueTable } from '@hawiyah/vue';
import { h as vh } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { paginationMarkup, recorder, resultsTexts, search, selectMarkup, tableMarkup } from './requests';

export function resultsCase(status: ResultsStatus): FixtureCase {
  // The first load has no rows and no pages yet. A failed request leaves those of the last answer, and so may an empty one.
  const listed = status !== 'loading', long = status !== 'ready';
  const headingLevel = long ? 3 : 2;
  const content = (t: FixtureContext['t']) => {
    const text = resultsTexts(t), found = search(t);
    return { ...text, ...found, resultsMessage: text.getResultsMessage(found.total), title: long ? t('Requests submitted to the General Directorate of Construction Licences this year', 'الطلبات المقدَّمة إلى الإدارة العامة للتراخيص الإنشائية خلال العام الحالي') : text.title };
  };
  return {
    vanilla(root, { t }) {
      const text = content(t), record = recorder(root);
      const pageSizes = text.pageSizeOptions.map((size) => ({ value: String(size), label: String(size) }));
      html(
        root,
        `<section class="hw-results" id="vanilla-results"><div class="hw-results-header hw-toolbar"><h${headingLevel} class="hw-results-title" id="vanilla-results-title" tabindex="-1">${text.title}</h${headingLevel}><p class="hw-results-status" role="status"></p><div class="hw-results-controls">${selectMarkup('vanilla-sort', text.sortLabel, text.sortOptions, 'data-hw-results-sort')}${selectMarkup('vanilla-page-size', text.pageSizeLabel, pageSizes, 'data-hw-results-page-size')}<button type="button" class="hw-button" data-variant="secondary" data-size="md">${text.exportLabel}</button></div></div>
${status === 'error' ? `<div class="hw-alert" data-tone="danger" role="alert"><div class="hw-alert-content"><p>${text.errorMessage}</p><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-results-retry>${text.retryLabel}</button></div></div>` : ''}
${status === 'empty' ? `<div class="hw-empty"><h${headingLevel + 1}>${text.emptyTitle}</h${headingLevel + 1}><p>${text.emptyDescription}</p></div>` : ''}
<div class="hw-results-content">${listed ? tableMarkup(text, text.rows, 'vanilla-caption') : `<div class="hw-stack">${'<div class="hw-skeleton" aria-hidden="true"></div>'.repeat(5)}</div>`}</div>
${listed ? `<div class="hw-results-pagination">${paginationMarkup(text, text.pages)}</div>` : ''}</section>`.replaceAll('\n', ''),
      );
      const results = createResultsView(root.querySelector<HTMLElement>('.hw-results')!, {
        status, resultsMessage: text.resultsMessage, loadingMessage: text.loadingMessage, emptyTitle: text.emptyTitle, errorMessage: text.errorMessage, pageSize: 10,
        onSortChange: (sort) => record({ sort }), onPageSizeChange: (pageSize) => record({ pageSize }), onRetry: () => record({ retry: true }),
      });
      const nav = root.querySelector<HTMLElement>('.hw-pagination');
      const pages = nav && createPagination(nav, { totalPages: text.pages, getPageLabel: text.getPageLabel, getGapLabel: text.getGapLabel, jumpLabel: text.jumpLabel, goLabel: text.goLabel, onPageChange: (page: number) => { record({ page }); results.focus(); } });
      const release = enhance(root);
      return () => { release(); pages?.destroy(); results.destroy(); };
    },
    react(root, { t }) {
      const text = content(t), record = recorder(root);
      let section: HTMLElement | null = null;
      return mountReact(root, h(ResultsView, {
        ref: (node: HTMLElement | null) => { section = node; },
        title: text.title, headingLevel, status, resultsMessage: text.resultsMessage, loadingMessage: text.loadingMessage, emptyTitle: text.emptyTitle, emptyDescription: text.emptyDescription, errorMessage: text.errorMessage,
        retryLabel: text.retryLabel, onRetry: () => record({ retry: true }),
        sortLabel: text.sortLabel, sortOptions: text.sortOptions, onSortChange: (sort: string) => record({ sort }),
        pageSizeLabel: text.pageSizeLabel, pageSizeOptions: text.pageSizeOptions, defaultPageSize: 10, onPageSizeChange: (pageSize: number) => record({ pageSize }),
        toolbar: h(Button, { variant: 'secondary' }, text.exportLabel),
        pagination: listed && h(Pagination, { label: text.paginationLabel, totalPages: text.pages, previousLabel: text.previousLabel, nextLabel: text.nextLabel, getPageLabel: text.getPageLabel, getGapLabel: text.getGapLabel, jumpLabel: text.jumpLabel, goLabel: text.goLabel, onPageChange: (page: number) => { record({ page }); section?.focus(); } }),
      }, listed ? h(Table, { caption: text.caption, columns: text.columns, rows: text.rows, emptyMessage: text.emptyTitle }) : h('div', { className: 'hw-stack' }, [1, 2, 3, 4, 5].map((line) => h(Skeleton, { key: line })))));
    },
    vue(root, { t }) {
      const text = content(t), record = recorder(root);
      let results: { focus(): void } | null = null;
      return mountVue(root, { render: () => vh(VueResultsView, {
        ref: (instance: unknown) => { results = instance as typeof results; },
        title: text.title, headingLevel, status, resultsMessage: text.resultsMessage, loadingMessage: text.loadingMessage, emptyTitle: text.emptyTitle, emptyDescription: text.emptyDescription, errorMessage: text.errorMessage,
        retryLabel: text.retryLabel, onRetry: () => record({ retry: true }),
        sortLabel: text.sortLabel, sortOptions: text.sortOptions, 'onUpdate:sort': (sort: string) => record({ sort }),
        pageSizeLabel: text.pageSizeLabel, pageSizeOptions: text.pageSizeOptions, defaultPageSize: 10, 'onUpdate:pageSize': (pageSize: number) => record({ pageSize }),
      }, {
        toolbar: () => vh(VueButton, { variant: 'secondary' }, () => text.exportLabel),
        default: () => (listed ? vh(VueTable, { caption: text.caption, columns: text.columns, rows: text.rows, emptyMessage: text.emptyTitle }) : vh('div', { class: 'hw-stack' }, [1, 2, 3, 4, 5].map((line) => vh(VueSkeleton, { key: line })))),
        ...(listed && { pagination: () => vh(VuePagination, { label: text.paginationLabel, totalPages: text.pages, previousLabel: text.previousLabel, nextLabel: text.nextLabel, getPageLabel: text.getPageLabel, getGapLabel: text.getGapLabel, jumpLabel: text.jumpLabel, goLabel: text.goLabel, 'onUpdate:modelValue': (page: number) => { record({ page }); results?.focus(); } }) }),
      }) });
    },
    angular(root, { t }) {
      const text = content(t), record = recorder(root);
      @Component({
        selector: 'fixture-results',
        standalone: true,
        imports: [HwButtonDirective, HwPaginationComponent, HwResultsViewComponent, HwSkeletonComponent, HwTableComponent],
        template: `<hw-results-view #results [title]="text.title" [headingLevel]="headingLevel" [status]="status" [resultsMessage]="text.resultsMessage" [loadingMessage]="text.loadingMessage" [emptyTitle]="text.emptyTitle" [emptyDescription]="text.emptyDescription" [errorMessage]="text.errorMessage" [retryLabel]="text.retryLabel" (retry)="record({retry: true})" [sortLabel]="text.sortLabel" [sortOptions]="text.sortOptions" (sortChange)="record({sort: $event})" [pageSizeLabel]="text.pageSizeLabel" [pageSizeOptions]="text.pageSizeOptions" [pageSize]="10" (pageSizeChange)="record({pageSize: $event})">
<button hwButton hwResultsToolbar variant="secondary">{{ text.exportLabel }}</button>
@if (listed) {<hw-table [caption]="text.caption" [columns]="text.columns" [rows]="text.rows" [emptyMessage]="text.emptyTitle" />} @else {<div class="hw-stack">@for (line of [1, 2, 3, 4, 5]; track line) {<hw-skeleton />}</div>}
@if (listed) {<hw-pagination hwResultsPagination [label]="text.paginationLabel" [totalPages]="text.pages" [previousLabel]="text.previousLabel" [nextLabel]="text.nextLabel" [getPageLabel]="text.getPageLabel" [getGapLabel]="text.getGapLabel" [jumpLabel]="text.jumpLabel" [goLabel]="text.goLabel" (pageChange)="record({page: $event}); results.focus()" />}</hw-results-view>`,
      })
      class FixtureResults { text = text; record = record; status = status; listed = listed; headingLevel = headingLevel; }
      return mountAngular(root, FixtureResults);
    },
  };
}
