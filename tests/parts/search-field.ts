import { reach } from '../../packages/core/test/fixtures/reader-focus';
import type { Fixture } from './support';

export default {
  vanilla: `<div class="hw-field hw-search-field" data-hw="search-field" data-hw-suggestions='["Residence permit"]' data-hw-results-message="{count} results"><label class="hw-label" for="query">Search</label><div class="hw-input-group"><div class="hw-search-control">
    <input class="hw-input" id="query" type="search" value="res" data-size="lg" data-variant="filled" data-hw-search-input><button class="hw-button hw-search-clear" type="button" data-variant="ghost" data-size="md" aria-label="Clear" data-hw-search-clear></button></div><button class="hw-button hw-search-submit" type="submit" data-variant="primary" data-size="lg" aria-label="Find"><span class="hw-search-submit-icon" aria-hidden="true"></span></button></div></div>`,
  react: ({ SearchField }, h) => [h(SearchField, { label: 'Search', clearLabel: 'Clear', searchLabel: 'Find', showSearchButton: true, defaultValue: 'res', suggestions: ['Residence permit'], getResultsMessage: '{count} results', size: 'lg', variant: 'filled' })],
  vue: ({ SearchField }, h) => [h(SearchField, { label: 'Search', clearLabel: 'Clear', searchLabel: 'Find', showSearchButton: true, defaultValue: 'res', suggestions: ['Residence permit'], getResultsMessage: '{count} results', size: 'lg', variant: 'filled' })],
  angular: `<hw-search-field label="Search" clearLabel="Clear" searchLabel="Find" showSearchButton value="res" [suggestions]="['Residence permit']" getResultsMessage="{count} results" size="lg" variant="filled" />`,
  show: root => reach(root.querySelector('input')!),
} satisfies Fixture;
