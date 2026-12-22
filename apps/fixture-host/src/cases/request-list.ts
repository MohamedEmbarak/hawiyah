// request-list: a complete list of requests, as a service builds it from the filter panel, the applied filters and the
// results view. The application keeps the filters, sorts, pages and loads; every answer takes 300 ms, and a request fails
// while the browser is offline. The empty message is the application's own, with a button that clears the filters. After a
// page change, and after that button, the application moves focus to the heading of the results.
import { Component, signal } from '@angular/core';
import { HwAppliedFiltersComponent, HwButtonDirective, HwCheckboxComponent, HwEmptyStateComponent, HwFilterGroupComponent, HwFilterPanelComponent, HwPaginationComponent, HwResultsViewComponent, HwSelectComponent, HwTableComponent, HwTextFieldComponent } from '@hawiyah/angular';
import { AppliedFilters, Button, Checkbox, EmptyState, FilterGroup, FilterPanel, Pagination, ResultsView, Select, Table, TextField } from '@hawiyah/react';
import { createAppliedFilters, createFilterPanel, createPagination, createResultsView, enhance } from '@hawiyah/vanilla';
import { AppliedFilters as VueAppliedFilters, Button as VueButton, Checkbox as VueCheckbox, EmptyState as VueEmptyState, FilterGroup as VueFilterGroup, FilterPanel as VueFilterPanel, Pagination as VuePagination, ResultsView as VueResultsView, Select as VueSelect, Table as VueTable, TextField as VueTextField } from '@hawiyah/vue';
import { useRef, useSyncExternalStore } from 'react';
import { h as vh, shallowRef } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { createRequestList, filterTexts, paginationMarkup, regions, resultsTexts, selectMarkup, statuses, tableMarkup } from '../shared/requests';

const content = (t: FixtureContext['t']) => ({ filters: filterTexts(t), list: resultsTexts(t), statuses: statuses(t), regions: regions(t) });

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = content(t);
    const pageSizes = text.list.pageSizeOptions.map((size) => ({ value: String(size), label: String(size) }));
    html(
      root,
      `<div class="hw-sidebar"><form class="hw-filter-panel" method="get">
<button type="button" class="hw-button hw-filter-panel-toggle" data-variant="outline" data-size="md"><span class="hw-icon" data-icon="filter-horizontal" aria-hidden="true"></span>${text.filters.filterLabel}</button>
<div class="hw-filter-panel-content">
<details class="hw-filter-group" open><summary class="hw-filter-group-summary">${text.filters.status}</summary><div class="hw-filter-group-content">${text.statuses.map((option) => `<div class="hw-field"><label class="hw-choice" for="vanilla-${option.value}"><input class="hw-checkbox" type="checkbox" id="vanilla-${option.value}" name="status" value="${option.value}">${option.label}</label></div>`).join('')}</div></details>
<details class="hw-filter-group" open><summary class="hw-filter-group-summary">${text.filters.details}</summary><div class="hw-filter-group-content"><div class="hw-field"><label class="hw-label" for="vanilla-number" id="vanilla-number-label">${text.filters.number}</label><input class="hw-input" id="vanilla-number" name="number" pattern="REQ-[0-9]{4}" aria-describedby="vanilla-number-hint"><p class="hw-hint" id="vanilla-number-hint">${text.filters.numberHint}</p></div><div class="hw-field"><label class="hw-label" for="vanilla-region" id="vanilla-region-label">${text.filters.region}</label><select class="hw-select" id="vanilla-region" name="region"><option value="">${text.filters.anyRegion}</option>${text.regions.map((option) => `<option value="${option.value}">${option.label}</option>`).join('')}</select></div></div></details>
<div class="hw-filter-panel-actions"><button type="submit" class="hw-button" data-variant="primary" data-size="md">${text.filters.applyLabel}</button><button type="button" class="hw-button" data-variant="ghost" data-size="md" data-hw-clear>${text.filters.clearLabel}</button></div>
</div></form>
<div class="hw-stack"><div class="hw-applied-filters"></div>
<section class="hw-results" id="vanilla-results"><div class="hw-results-header hw-toolbar"><h2 class="hw-results-title" id="vanilla-results-title" tabindex="-1">${text.list.title}</h2><p class="hw-results-status" role="status"></p><div class="hw-results-controls">${selectMarkup('vanilla-sort', text.list.sortLabel, text.list.sortOptions, 'data-hw-results-sort')}${selectMarkup('vanilla-page-size', text.list.pageSizeLabel, pageSizes, 'data-hw-results-page-size')}</div></div>
<div class="hw-alert" data-tone="danger" role="alert" hidden><div class="hw-alert-content"><p>${text.list.errorMessage}</p><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-results-retry>${text.list.retryLabel}</button></div></div>
<div class="hw-empty" data-hw-results-empty hidden><span class="hw-empty-icon" aria-hidden="true"><span class="hw-icon" data-icon="search-01"></span></span><h3>${text.list.emptyTitle}</h3><p>${text.list.emptyDescription}</p><button type="button" class="hw-button" data-variant="secondary" data-size="md">${text.filters.clearLabel}</button></div>
<div class="hw-results-content"></div><div class="hw-results-pagination"></div></section></div></div>`.replaceAll('\n', ''),
    );
    const find = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
    const boxes = [...root.querySelectorAll<HTMLInputElement>('[name="status"]')], number = find<HTMLInputElement>('[name="number"]'), region = find<HTMLSelectElement>('[name="region"]');
    let pages: { destroy(): void } | undefined, release = () => {}, answer: unknown;
    const show = () => {
      const { state, items } = store;
      for (const box of boxes) box.checked = state.draft.status.includes(box.value);
      if (number.value !== state.draft.number) number.value = state.draft.number;
      region.value = state.draft.region;
      panel.setActiveCount(items.length); applied.setItems(items);
      results.setStatus(state.status, state.status === 'ready' ? text.list.getResultsMessage(state.total) : undefined);
      if (state.rows === answer) return;
      // Another answer: other rows, and a pagination for another number of pages.
      answer = state.rows; pages?.destroy(); release();
      find('.hw-results-content').innerHTML = tableMarkup(text.list, state.rows, 'vanilla-caption');
      find('.hw-results-pagination').innerHTML = paginationMarkup(text.list);
      pages = createPagination(find('.hw-pagination'), { page: state.page, totalPages: state.pages, getPageLabel: text.list.getPageLabel, getGapLabel: text.list.getGapLabel, jumpLabel: text.list.jumpLabel, goLabel: text.list.goLabel, onPageChange: (page) => { store.turnTo(page); results.focus(); } });
      release = enhance(root);
    };
    const store = createRequestList(t, show);
    const panel = createFilterPanel(find<HTMLFormElement>('form'), { label: text.filters.label, getActiveMessage: text.filters.getActiveMessage, onApply: () => store.apply(), onClear: () => store.clear() });
    const applied = createAppliedFilters(find('.hw-applied-filters'), { label: text.filters.appliedLabel, items: [], getRemoveLabel: text.filters.getRemoveLabel, onRemove: (id) => store.remove(id) });
    const results = createResultsView(find('.hw-results'), {
      resultsMessage: text.list.getResultsMessage(store.state.total), loadingMessage: text.list.loadingMessage, emptyTitle: text.list.emptyTitle, pageSize: store.state.pageSize,
      onSortChange: (sort) => store.sortBy(sort), onPageSizeChange: (size) => store.resize(size), onRetry: () => store.retry(),
    });
    for (const box of boxes) box.addEventListener('change', () => store.check(box.value, box.checked));
    number.addEventListener('input', () => store.edit({ number: number.value }));
    region.addEventListener('change', () => store.edit({ region: region.value }));
    find('[data-hw-results-empty] button').addEventListener('click', () => { store.clear(); results.focus(); });
    show();
    return () => { release(); pages?.destroy(); results.destroy(); applied.destroy(); panel.destroy(); };
  },
  react(root, { t }) {
    const text = content(t);
    const listeners = new Set<() => void>(), store = createRequestList(t, () => listeners.forEach((listener) => listener()));
    const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
    function RequestList() {
      const state = useSyncExternalStore(subscribe, () => store.state), results = useRef<HTMLElement>(null), { items } = store;
      return h('div', { className: 'hw-sidebar' },
        h(FilterPanel, { label: text.filters.label, filterLabel: text.filters.filterLabel, applyLabel: text.filters.applyLabel, clearLabel: text.filters.clearLabel, activeCount: items.length, getActiveMessage: text.filters.getActiveMessage, onApply: store.apply, onClear: store.clear },
          h(FilterGroup, { label: text.filters.status }, text.statuses.map((option) => h(Checkbox, { key: option.value, label: option.label, name: 'status', value: option.value, checked: state.draft.status.includes(option.value), onChange: (event: { currentTarget: HTMLInputElement }) => store.check(option.value, event.currentTarget.checked) }))),
          h(FilterGroup, { label: text.filters.details },
            h(TextField, { label: text.filters.number, hint: text.filters.numberHint, name: 'number', pattern: 'REQ-[0-9]{4}', value: state.draft.number, onChange: (event: { currentTarget: HTMLInputElement }) => store.edit({ number: event.currentTarget.value }) }),
            h(Select, { label: text.filters.region, name: 'region', placeholder: text.filters.anyRegion, options: text.regions, value: state.draft.region, onChange: (event: { currentTarget: HTMLSelectElement }) => store.edit({ region: event.currentTarget.value }) }))),
        h('div', { className: 'hw-stack' },
          h(AppliedFilters, { label: text.filters.appliedLabel, items, getRemoveLabel: text.filters.getRemoveLabel, onRemove: store.remove }),
          h(ResultsView, {
            ref: results, title: text.list.title, status: state.status, resultsMessage: text.list.getResultsMessage(state.total), loadingMessage: text.list.loadingMessage, emptyTitle: text.list.emptyTitle, errorMessage: text.list.errorMessage, retryLabel: text.list.retryLabel, onRetry: store.retry,
            sortLabel: text.list.sortLabel, sortOptions: text.list.sortOptions, sort: state.sort, onSortChange: store.sortBy, pageSizeLabel: text.list.pageSizeLabel, pageSizeOptions: text.list.pageSizeOptions, pageSize: state.pageSize, onPageSizeChange: store.resize,
            empty: h(EmptyState, { title: text.list.emptyTitle, description: text.list.emptyDescription, icon: h('span', { className: 'hw-icon', 'data-icon': 'search-01' }), action: h(Button, { variant: 'secondary', onClick: () => { store.clear(); results.current?.focus(); } }, text.filters.clearLabel) }),
            pagination: h(Pagination, { label: text.list.paginationLabel, page: state.page, totalPages: state.pages, previousLabel: text.list.previousLabel, nextLabel: text.list.nextLabel, getPageLabel: text.list.getPageLabel, getGapLabel: text.list.getGapLabel, jumpLabel: text.list.jumpLabel, goLabel: text.list.goLabel, onPageChange: (page: number) => { store.turnTo(page); results.current?.focus(); } }),
          }, h(Table, { caption: text.list.caption, columns: text.list.columns, rows: state.rows, emptyMessage: text.list.emptyTitle }))));
    }
    return mountReact(root, h(RequestList));
  },
  vue(root, { t }) {
    const text = content(t), store = createRequestList(t, () => { current.value = store.state; }), current = shallowRef(store.state);
    let results: { focus(): void } | null = null;
    return mountVue(root, { render: () => {
      const state = current.value, { items } = store;
      return vh('div', { class: 'hw-sidebar' }, [
        vh(VueFilterPanel, { label: text.filters.label, filterLabel: text.filters.filterLabel, applyLabel: text.filters.applyLabel, clearLabel: text.filters.clearLabel, activeCount: items.length, getActiveMessage: text.filters.getActiveMessage, onApply: store.apply, onClear: store.clear }, () => [
          vh(VueFilterGroup, { label: text.filters.status }, () => text.statuses.map((option) => vh(VueCheckbox, { key: option.value, label: option.label, name: 'status', value: option.value, modelValue: state.draft.status.includes(option.value), 'onUpdate:modelValue': (checked: boolean) => store.check(option.value, checked) }))),
          vh(VueFilterGroup, { label: text.filters.details }, () => [
            vh(VueTextField, { label: text.filters.number, hint: text.filters.numberHint, name: 'number', pattern: 'REQ-[0-9]{4}', modelValue: state.draft.number, 'onUpdate:modelValue': (number: string) => store.edit({ number }) }),
            vh(VueSelect, { label: text.filters.region, name: 'region', placeholder: text.filters.anyRegion, options: text.regions, modelValue: state.draft.region, 'onUpdate:modelValue': (region: string) => store.edit({ region }) }),
          ]),
        ]),
        vh('div', { class: 'hw-stack' }, [
          vh(VueAppliedFilters, { label: text.filters.appliedLabel, items, getRemoveLabel: text.filters.getRemoveLabel, onRemove: store.remove }),
          vh(VueResultsView, {
            ref: (instance: unknown) => { results = instance as typeof results; },
            title: text.list.title, status: state.status, resultsMessage: text.list.getResultsMessage(state.total), loadingMessage: text.list.loadingMessage, emptyTitle: text.list.emptyTitle, errorMessage: text.list.errorMessage, retryLabel: text.list.retryLabel, onRetry: store.retry,
            sortLabel: text.list.sortLabel, sortOptions: text.list.sortOptions, sort: state.sort, 'onUpdate:sort': store.sortBy, pageSizeLabel: text.list.pageSizeLabel, pageSizeOptions: text.list.pageSizeOptions, pageSize: state.pageSize, 'onUpdate:pageSize': store.resize,
          }, {
            empty: () => vh(VueEmptyState, { title: text.list.emptyTitle, description: text.list.emptyDescription }, { icon: () => vh('span', { class: 'hw-icon', 'data-icon': 'search-01' }), action: () => vh(VueButton, { variant: 'secondary', onClick: () => { store.clear(); results?.focus(); } }, () => text.filters.clearLabel) }),
            default: () => vh(VueTable, { caption: text.list.caption, columns: text.list.columns, rows: state.rows, emptyMessage: text.list.emptyTitle }),
            pagination: () => vh(VuePagination, { label: text.list.paginationLabel, modelValue: state.page, totalPages: state.pages, previousLabel: text.list.previousLabel, nextLabel: text.list.nextLabel, getPageLabel: text.list.getPageLabel, getGapLabel: text.list.getGapLabel, jumpLabel: text.list.jumpLabel, goLabel: text.list.goLabel, 'onUpdate:modelValue': (page: number) => { store.turnTo(page); results?.focus(); } }),
          }),
        ]),
      ]);
    } });
  },
  angular(root, { t }) {
    const text = content(t);
    @Component({
      selector: 'fixture-request-list',
      standalone: true,
      imports: [HwAppliedFiltersComponent, HwButtonDirective, HwCheckboxComponent, HwEmptyStateComponent, HwFilterGroupComponent, HwFilterPanelComponent, HwPaginationComponent, HwResultsViewComponent, HwSelectComponent, HwTableComponent, HwTextFieldComponent],
      template: `<div class="hw-sidebar"><hw-filter-panel [label]="text.filters.label" [filterLabel]="text.filters.filterLabel" [applyLabel]="text.filters.applyLabel" [clearLabel]="text.filters.clearLabel" [activeCount]="store.items.length" [getActiveMessage]="text.filters.getActiveMessage" (apply)="store.apply()" (clear)="store.clear()">
<hw-filter-group [label]="text.filters.status">@for (option of text.statuses; track option.value) {<hw-checkbox [label]="option.label" name="status" [submitValue]="option.value" [value]="state().draft.status.includes(option.value)" (valueChange)="store.check(option.value, $event)" />}</hw-filter-group>
<hw-filter-group [label]="text.filters.details"><hw-text-field [label]="text.filters.number" [hint]="text.filters.numberHint" name="number" pattern="REQ-[0-9]{4}" [value]="state().draft.number" (valueChange)="store.edit({number: $event})" /><hw-select [label]="text.filters.region" name="region" [placeholder]="text.filters.anyRegion" [options]="text.regions" [value]="state().draft.region" (valueChange)="store.edit({region: $event})" /></hw-filter-group></hw-filter-panel>
<div class="hw-stack"><hw-applied-filters [label]="text.filters.appliedLabel" [items]="store.items" [getRemoveLabel]="text.filters.getRemoveLabel" (remove)="store.remove($event)" />
<hw-results-view #results [title]="text.list.title" [status]="state().status" [resultsMessage]="text.list.getResultsMessage(state().total)" [loadingMessage]="text.list.loadingMessage" [emptyTitle]="text.list.emptyTitle" [errorMessage]="text.list.errorMessage" [retryLabel]="text.list.retryLabel" (retry)="store.retry()" [sortLabel]="text.list.sortLabel" [sortOptions]="text.list.sortOptions" [sort]="state().sort" (sortChange)="store.sortBy($event)" [pageSizeLabel]="text.list.pageSizeLabel" [pageSizeOptions]="text.list.pageSizeOptions" [pageSize]="state().pageSize" (pageSizeChange)="store.resize($event)">
<hw-empty-state hwResultsEmpty [title]="text.list.emptyTitle" [description]="text.list.emptyDescription"><span hwEmptyIcon class="hw-icon" data-icon="search-01"></span><button hwButton hwEmptyAction variant="secondary" (click)="store.clear(); results.focus()">{{ text.filters.clearLabel }}</button></hw-empty-state>
<hw-table [caption]="text.list.caption" [columns]="text.list.columns" [rows]="state().rows" [emptyMessage]="text.list.emptyTitle" />
<hw-pagination hwResultsPagination [label]="text.list.paginationLabel" [page]="state().page" [totalPages]="state().pages" [previousLabel]="text.list.previousLabel" [nextLabel]="text.list.nextLabel" [getPageLabel]="text.list.getPageLabel" [getGapLabel]="text.list.getGapLabel" [jumpLabel]="text.list.jumpLabel" [goLabel]="text.list.goLabel" (pageChange)="store.turnTo($event); results.focus()" />
</hw-results-view></div></div>`,
    })
    class FixtureRequestList {
      text = text;
      store = createRequestList(t, () => this.state.set(this.store.state));
      state = signal(this.store.state);
    }
    return mountAngular(root, FixtureRequestList);
  },
};

export default fixture;
