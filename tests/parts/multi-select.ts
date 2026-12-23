import type { Fixture } from './support';

export default {
  vanilla: `<fieldset class="hw-field hw-multi-select" aria-invalid="true" data-hw="multi-select" data-hw-results-message="{count} results" data-hw-selected-message="{count} chosen"><legend class="hw-label">Documents</legend><label class="hw-label" for="filter">Filter</label><input class="hw-input" id="filter" type="search" aria-invalid="true" data-hw-multiselect-search>
    <div class="hw-multi-select-options"><label class="hw-choice" data-hw-option><input class="hw-checkbox" type="checkbox" value="a" checked>Permit</label></div><span class="hw-sr-only" data-hw-status></span><p class="hw-multi-select-selected" role="status" data-hw-selected-status></p><p class="hw-error">Choose one.</p></fieldset>`,
  react: ({ MultiSelect }, h) => [h(MultiSelect, { label: 'Documents', searchLabel: 'Filter', emptyMessage: 'None', getResultsMessage: '{count} results', getSelectedMessage: '{count} chosen', options: [{ value: 'a', label: 'Permit' }], defaultValue: ['a'], error: 'Choose one.' })],
  vue: ({ MultiSelect }, h) => [h(MultiSelect, { label: 'Documents', searchLabel: 'Filter', emptyMessage: 'None', getResultsMessage: '{count} results', getSelectedMessage: '{count} chosen', options: [{ value: 'a', label: 'Permit' }], defaultValue: ['a'], error: 'Choose one.' })],
  angular: `<hw-multi-select label="Documents" searchLabel="Filter" emptyMessage="None" getResultsMessage="{count} results" getSelectedMessage="{count} chosen" [options]="[{value: 'a', label: 'Permit'}]" [value]="['a']" error="Choose one." />`,
} satisfies Fixture;
