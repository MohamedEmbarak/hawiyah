import type { Fixture } from './support';

const texts = { title: 'Requests', resultsMessage: '8 requests', loadingMessage: 'Loading', emptyTitle: 'None', errorMessage: 'Failed', sortLabel: 'Sort' };

export default {
  vanilla: `<section class="hw-results" data-hw="results-view" data-status="ready" aria-labelledby="results"><div class="hw-results-header hw-toolbar"><h2 class="hw-results-title" id="results" tabindex="-1">Requests</h2><p class="hw-results-status" role="status">8 requests</p><div class="hw-results-controls"><div class="hw-results-control"><div class="hw-field">
    <label class="hw-label" for="sort">Sort</label><select class="hw-select" id="sort" data-size="md" data-variant="outline" data-hw-results-sort><option value="new">New</option></select></div></div></div></div><div class="hw-results-content">Rows</div><div class="hw-results-pagination">Pages</div></section>`,
  react: ({ ResultsView }, h) => [h(ResultsView, { ...texts, sortOptions: [{ value: 'new', label: 'New' }], defaultSort: 'new', pagination: 'Pages' }, 'Rows')],
  vue: ({ ResultsView }, h) => [h(ResultsView, { ...texts, sortOptions: [{ value: 'new', label: 'New' }], defaultSort: 'new' }, { default: () => 'Rows', pagination: () => 'Pages' })],
  angular: `<hw-results-view title="Requests" resultsMessage="8 requests" loadingMessage="Loading" emptyTitle="None" errorMessage="Failed" sortLabel="Sort" [sortOptions]="[{value: 'new', label: 'New'}]" sort="new">Rows<span hwResultsPagination>Pages</span></hw-results-view>`,
} satisfies Fixture;
