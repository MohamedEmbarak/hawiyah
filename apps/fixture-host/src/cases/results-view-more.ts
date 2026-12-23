// results-view-more: a list of requests that grows by ten with each press of the button below it, in place of pages. An answer
// takes 300 ms; while the body has `data-hold` none comes, so that a test can look at the busy button. The last answer takes
// the button away.
import { Component, signal } from '@angular/core';
import { HwResultsViewComponent } from '@hawiyah/angular';
import { ResultsView } from '@hawiyah/react';
import { createResultsView } from '@hawiyah/vanilla';
import { ResultsView as VueResultsView } from '@hawiyah/vue';
import { useSyncExternalStore } from 'react';
import { h as vh, shallowRef } from 'vue';
import { h, html, mountAngular, mountReact, mountVue, type FixtureCase, type FixtureContext } from '../host';
import { recorder, resultsTexts, search, selectMarkup, type RequestRow } from '../shared/requests';

const content = (t: FixtureContext['t']) => {
  const { title, loadingMessage, sortLabel, sortOptions } = resultsTexts(t);
  return { title, loadingMessage, sortLabel, sortOptions, loadMoreLabel: t('Show more requests', 'عرض المزيد من الطلبات'), getMessage: (shown: number, total: number) => t(`${shown} of ${total} requests`, `${shown} من ${total} طلبًا`) };
};
const details = (row: RequestRow) => `${row.number} · ${row.region} · ${row.date}`;

/** What the application keeps: the requests that it has, how many there are, and whether more are on their way. */
function createList(t: FixtureContext['t'], changed: () => void) {
  let state = { ...search(t, { pageSize: 8 }), loadingMore: false };
  const update = (change: Partial<typeof state>) => { state = { ...state, ...change }; changed(); };
  return {
    get state() { return state; },
    get hasMore() { return state.rows.length < state.total; },
    more() {
      update({ loadingMore: true });
      const answer = () => { if (document.body.dataset.hold === undefined) update({ ...search(t, { pageSize: state.rows.length + 10 }), loadingMore: false }); else setTimeout(answer, 20); };
      setTimeout(answer, 300);
    },
  };
}

const fixture: FixtureCase = {
  vanilla(root, { t }) {
    const text = content(t), record = recorder(root), store = createList(t, () => show());
    const items = (rows: readonly RequestRow[]) => rows.map((row) => `<li class="hw-card"><div class="hw-card-body"><a class="hw-link" href="#${row.number}">${row.service}</a><p>${details(row)}</p></div></li>`).join('');
    html(root, `<section class="hw-results" id="vanilla-results"><div class="hw-results-header hw-toolbar"><h2 class="hw-results-title" id="vanilla-results-title" tabindex="-1">${text.title}</h2><p class="hw-results-status" role="status"></p><div class="hw-results-controls">${selectMarkup('vanilla-results-sort', text.sortLabel, text.sortOptions, 'data-hw-results-sort')}</div></div><div class="hw-results-content"><ul class="hw-stack" role="list">${items(store.state.rows)}</ul></div><div class="hw-results-more"><button type="button" class="hw-button" data-variant="secondary" data-size="md" data-hw-load-more>${text.loadMoreLabel}</button></div></section>`);
    const view = createResultsView(root.querySelector<HTMLElement>('.hw-results')!, {
      resultsMessage: text.getMessage(store.state.rows.length, store.state.total), loadingMessage: text.loadingMessage, onLoadMore: () => { record({ loadMore: true }); store.more(); },
    });
    const show = () => {
      const { rows, total, loadingMore } = store.state, list = root.querySelector('ul')!;
      view.setLoadingMore(loadingMore); view.setHasMore(store.hasMore);
      list.insertAdjacentHTML('beforeend', items(rows.slice(list.children.length)));
      view.setStatus('ready', text.getMessage(rows.length, total));
    };
    return () => view.destroy();
  },
  react(root, { t }) {
    const text = content(t), record = recorder(root), listeners = new Set<() => void>(), store = createList(t, () => listeners.forEach((listener) => listener()));
    const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
    function Requests() {
      const { rows, total, loadingMore } = useSyncExternalStore(subscribe, () => store.state);
      return h(ResultsView, {
        title: text.title, resultsMessage: text.getMessage(rows.length, total), loadingMessage: text.loadingMessage, sortLabel: text.sortLabel, sortOptions: text.sortOptions,
        hasMore: store.hasMore, loadingMore, loadMoreLabel: text.loadMoreLabel, onLoadMore: () => { record({ loadMore: true }); store.more(); },
      }, h('ul', { className: 'hw-stack', role: 'list' }, rows.map((row) => h('li', { key: row.number, className: 'hw-card' }, h('div', { className: 'hw-card-body' }, h('a', { className: 'hw-link', href: `#${row.number}` }, row.service), h('p', null, details(row)))))));
    }
    return mountReact(root, h(Requests));
  },
  vue(root, { t }) {
    const text = content(t), record = recorder(root), store = createList(t, () => { current.value = store.state; }), current = shallowRef(store.state);
    return mountVue(root, { render: () => {
      const { rows, total, loadingMore } = current.value;
      return vh(VueResultsView, {
        title: text.title, resultsMessage: text.getMessage(rows.length, total), loadingMessage: text.loadingMessage, sortLabel: text.sortLabel, sortOptions: text.sortOptions,
        hasMore: store.hasMore, loadingMore, loadMoreLabel: text.loadMoreLabel, onLoadMore: () => { record({ loadMore: true }); store.more(); },
      }, () => vh('ul', { class: 'hw-stack', role: 'list' }, rows.map((row) => vh('li', { key: row.number, class: 'hw-card' }, vh('div', { class: 'hw-card-body' }, [vh('a', { class: 'hw-link', href: `#${row.number}` }, row.service), vh('p', details(row))])))));
    } });
  },
  angular(root, { t }) {
    const text = content(t), record = recorder(root);
    @Component({
      selector: 'fixture-results-more',
      standalone: true,
      imports: [HwResultsViewComponent],
      template: `<hw-results-view [title]="text.title" [resultsMessage]="text.getMessage(state().rows.length, state().total)" [loadingMessage]="text.loadingMessage" [sortLabel]="text.sortLabel" [sortOptions]="text.sortOptions" [hasMore]="store.hasMore" [loadingMore]="state().loadingMore" [loadMoreLabel]="text.loadMoreLabel" (moreRequested)="record({loadMore: true}); store.more()"><ul class="hw-stack" role="list">@for (row of state().rows; track row.number) {<li class="hw-card"><div class="hw-card-body"><a class="hw-link" [href]="'#' + row.number">{{ row.service }}</a><p>{{ details(row) }}</p></div></li>}</ul></hw-results-view>`,
    })
    class FixtureResultsMore {
      text = text; record = record; details = details;
      store = createList(t, () => this.state.set(this.store.state));
      state = signal(this.store.state);
    }
    return mountAngular(root, FixtureResultsMore);
  },
};

export default fixture;
